import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import api from "./api";
import SendInput from "./components/SendInput";
import reducer, { addMessage, mergeHistory } from "./redux/messageSlice";
import userReducer, { setAuthUser, setSelectedUser } from "./redux/userSlice";

jest.mock("./api", () => ({ __esModule: true, default: { post: jest.fn() } }));

const sent = { _id: "sent", createdAt: "2026-11-30T10:00:00Z" };
const received = { _id: "received", createdAt: "2026-11-30T10:01:00Z" };

test("a delayed send stays in the original conversation after switching chats", async () => {
  const store = configureStore({
    reducer: { user: userReducer, message: reducer, socket: (state = { socket: null }) => state },
  });
  store.dispatch(setAuthUser({ _id: "me" }));
  store.dispatch(setSelectedUser({ _id: "alice", fullName: "Alice" }));
  store.dispatch(mergeHistory({ peerId: "bob", messages: [received] }));

  let finishSend;
  api.post.mockReturnValueOnce(new Promise((resolve) => { finishSend = resolve; }));
  const composer = (peerId) => (
    <Provider store={store}><SendInput key={peerId} /></Provider>
  );
  const { rerender } = render(composer("alice"));
  fireEvent.change(screen.getByRole("textbox", { name: "Message Alice" }), { target: { value: "Hi" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(api.post).toHaveBeenCalledWith("/api/v1/message/send/alice", { message: "Hi" });

  act(() => store.dispatch(setSelectedUser({ _id: "bob", fullName: "Bob" })));
  rerender(composer("bob"));
  fireEvent.change(screen.getByRole("textbox", { name: "Message Bob" }), { target: { value: "New draft" } });
  await act(async () => finishSend({ data: { newMessage: sent } }));

  expect(store.getState().message.byPeer.bob).toEqual([received]);
  expect(store.getState().message.byPeer.alice).toEqual([sent]);
  expect(screen.getByRole("textbox", { name: "Message Bob" }).value).toBe("New draft");
});

test("late history keeps live messages and removes duplicate IDs", () => {
  const live = reducer(undefined, addMessage({ peerId: "alice", message: received }));
  const staleHistory = reducer(live, mergeHistory({ peerId: "alice", messages: [sent] }));
  expect(staleHistory.byPeer.alice).toEqual([sent, received]);

  const completeHistory = reducer(staleHistory, mergeHistory({
    peerId: "alice",
    messages: [sent, received],
  }));
  expect(completeHistory.byPeer.alice).toEqual([sent, received]);
});

test("ending the session clears cached conversations", () => {
  const previousSession = reducer(undefined, addMessage({ peerId: "alice", message: sent }));
  expect(reducer(previousSession, setAuthUser(null)).byPeer).toEqual({});
});
