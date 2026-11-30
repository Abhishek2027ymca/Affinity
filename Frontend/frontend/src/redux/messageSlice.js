import { createSlice } from "@reduxjs/toolkit";
import { setAuthUser } from "./userSlice";

const messageSlice = createSlice({
  name: "message",
  initialState: {
    byPeer: {},
  },
  reducers: {
    mergeHistory: (state, action) => {
      const { peerId, messages } = action.payload;
      const merged = new Map(messages.map((message) => [message._id, message]));
      for (const message of state.byPeer[peerId] ?? []) {
        merged.set(message._id, message);
      }
      state.byPeer[peerId] = [...merged.values()].sort(
        (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
      );
    },
    addMessage: (state, action) => {
      const { peerId, message } = action.payload;
      const list = (state.byPeer[peerId] ??= []);
      if (!list.some((item) => item._id === message._id)) {
        list.push(message);
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(setAuthUser, (state) => {
      state.byPeer = {};
    });
  },
});

export const { mergeHistory, addMessage } = messageSlice.actions;
export default messageSlice.reducer;
