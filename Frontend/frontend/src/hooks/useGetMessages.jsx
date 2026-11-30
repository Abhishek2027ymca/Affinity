import { useEffect } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import api from "../api";
import { mergeHistory } from "../redux/messageSlice";
import { setAuthUser } from "../redux/userSlice";
import { clearUnread } from "../redux/uiSlice";
import toast from "react-hot-toast";

// loads the conversation with the selected user whenever the selection changes
const useGetMessages = () => {
  const selectedId = useSelector((store) => store.user.selectedUser?._id);
  const authUser = useSelector((store) => store.user.authUser);
  const dispatch = useDispatch();
  const store = useStore();

  useEffect(() => {
    if (!selectedId || !authUser) return;
    const request = new AbortController();
    const isCurrentSession = () => !request.signal.aborted && store.getState().user.authUser === authUser;

    dispatch(clearUnread(selectedId));

    api
      .get(`/api/v1/message/${selectedId}`, { signal: request.signal })
      .then((res) => {
        if (isCurrentSession()) {
          dispatch(mergeHistory({ peerId: selectedId, messages: res.data }));
        }
      })
      .catch((error) => {
        if (!isCurrentSession()) return;
        if (error.response?.status === 401) {
          dispatch(setAuthUser(null));
          return;
        }
        toast.error("Could not load message history.");
        dispatch(mergeHistory({ peerId: selectedId, messages: [] }));
      });

    return () => request.abort();
  }, [selectedId, authUser, dispatch, store]);
};

export default useGetMessages;
