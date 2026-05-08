import { useEffect, useRef, useState } from "react";
import api from "../components/ApiHandler";
import { socket } from "../socket";

export const useChat = (userId, chat, dispatch) => {
  const joinedRef = useRef(null);
  const typingTimeout = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [noForward, setNoForward] = useState(false);
  const [replyMsg, setReplyMsg] = useState(null);
  // const user = JSON.parse(localStorage.getItem("user"));
  const [groups, setGroups] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [page, setPage] = useState(0);
  const limit = 40;
  const textRef = useRef(null);
  const user = JSON.parse(localStorage.getItem("user"));
  /* SOCKET INIT */
  useEffect(() => {
    if (!userId) return;

    if (!socket.connected) socket.connect();
    socket.emit("join", { userId });

    socket.on("force-logout", () => {
      localStorage.clear();
      window.location.href = "/";
    });

    return () => {
      socket.off("force-logout");
    };
  }, [userId]);

  /* JOIN CHAT + LOAD MESSAGES */

  //     if (!chat.activeChat?.chatId) return;

  //     const { chatId } = chat.activeChat;

  //     if (joinedRef.current !== chatId) {
  //       socket.emit("join-chat", { chatId });
  //       joinedRef.current = chatId;
  //     }

  //     // 1️⃣ Load messages
  //     api.get(`/api/chat/${chatId}`).then((res) => {
  //       dispatch({ type: "SET_MESSAGES", payload: res.data });
  //     });

  //     // 2️⃣ Mark chat as read (🔥 THIS IS IMPORTANT)
  //     api.post(`/api/chat/${chatId}/read`);
  //   }, [chat.activeChat?.chatId]);
  // useEffect(() => {
  //   if (!chat.activeChat?.chatId) return;

  //   const { chatId } = chat.activeChat;

  //   if (joinedRef.current !== chatId) {
  //     socket.emit("join-chat", { chatId });
  //     joinedRef.current = chatId;
  //   }

  //   const loadChat = async () => {
  //     // 1️⃣ Load messages
  //     const res = await api.get(`/api/chat/${chatId}`);
  //     dispatch({ type: "SET_MESSAGES", payload: res.data });

  //     // 2️⃣ Mark as read
  //     await api.post(`/api/chat/${chatId}/read`);

  //     // 3️⃣ 🔥 IMPORTANT: Refresh contacts to remove unread badge
  //     // socket.emit("chat-updated"); // trigger backend event
  //   };

  //   loadChat();
  // }, [chat.activeChat?.chatId]);
  useEffect(() => {
    if (!chat.activeChat?.chatId) return;

    const { chatId } = chat.activeChat;

    // join socket
    if (joinedRef.current !== chatId) {
      socket.emit("join-chat", { chatId });
      joinedRef.current = chatId;
    }

    // reset when chat changes
    setPage(0);
    setHasMore(true);

    const loadChat = async () => {
      const res = await api.get(`/api/chat/${chatId}?limit=${limit}&offset=0`);

      dispatch({ type: "SET_MESSAGES", payload: res.data });

      await api.post(`/api/chat/${chatId}/read`);
    };

    loadChat();
  }, [chat.activeChat?.chatId]);
  const loadMoreMessages = async () => {
    if (!chat.activeChat?.chatId || !hasMore || isLoadingMore) return;

    setIsLoadingMore(true);

    const nextPage = page + 1;
    const chatId = chat.activeChat.chatId;

    const start = Date.now(); // ⏱ start timer

    const res = await api.get(
      `/api/chat/${chatId}?limit=${limit}&offset=${nextPage * limit}`,
    );

    // ⏳ ensure at least 400ms loader visible
    const elapsed = Date.now() - start;
    if (elapsed < 400) {
      await new Promise((r) => setTimeout(r, 400 - elapsed));
    }

    if (res.data.length === 0) {
      setHasMore(false);
      setIsLoadingMore(false);
      return;
    }

    dispatch({
      type: "PREPEND_MESSAGES",
      payload: res.data,
    });

    setPage(nextPage);
    setIsLoadingMore(false);
  };
  useEffect(() => {
    if (!chat.activeChat?.isGroup) return;
    if (!chat.activeChat.groupKey || !chat.activeChat.groupId) return;

    const { groupKey, groupId } = chat.activeChat;

    socket.emit("join-group", {
      groupKey,
      userId,
    });

    // 1️⃣ Load messages
    api.get(`/api/groups/${groupId}/messages`).then((res) => {
      dispatch({ type: "SET_MESSAGES", payload: res.data });
    });

    // 2️⃣ Mark group as read
    api.post(`/api/groups/${groupId}/read`);
  }, [
    chat.activeChat?.isGroup,
    chat.activeChat?.groupKey,
    chat.activeChat?.groupId,
  ]);

  /* TYPING LISTENERS */
  useEffect(() => {
    socket.on("typing", ({ chatId, userId }) => {
      dispatch({
        type: "SET_TYPING",
        chatId,
        userId,
        value: true,
      });
    });

    socket.on("stop-typing", ({ chatId, userId }) => {
      dispatch({
        type: "SET_TYPING",
        chatId,
        userId,
        value: false,
      });
    });

    return () => {
      socket.off("typing");
      socket.off("stop-typing");
    };
  }, []);

  const handleSendClick = () => {
    if (!chat.activeChat) return;

    // 1️⃣ FILE
    if (selectedFile) {
      handleFileUpload(selectedFile);
      setSelectedFile(null);
      setFilePreview(null);
      return;
    }

    if (!chat.input.trim()) return;

    // 2️⃣ GROUP MESSAGE
    if (chat.activeChat.isGroup) {
      socket.emit("send-group-message", {
        groupKey: chat.activeChat.groupKey,
        senderId: userId,
        message: chat.input,
        messageType: "text",
        no_forward: noForward,
        reply_to: replyMsg?.message_id || null,
      });
    }
    // 3️⃣ DIRECT MESSAGE
    else {
      socket.emit("send-message", {
        chatId: chat.activeChat.chatId,
        senderId: userId,
        receiverId: chat.activeChat.userId,
        message: chat.input,
        messageType: "text",
        no_forward: noForward,
        reply_to: replyMsg?.message_id || null,
      });

      socket.emit("stop-typing", {
        chatId: chat.activeChat.chatId,
      });
    }

    setReplyMsg(null);
    setNoForward(false);
    dispatch({ type: "SET_INPUT", payload: "" });
    if (textRef.current) {
      textRef.current.style.height = "36px";
    }
  };

  const handleFileUpload = async (file) => {
    if (!file || !chat.activeChat) return;

    const formData = new FormData();
    formData.append("file", file);

    // 1️⃣ upload file
    const res = await api.post("/api/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    // 2️⃣ GROUP FILE
    if (chat.activeChat.isGroup) {
      socket.emit("send-group-message", {
        groupKey: chat.activeChat.groupKey,
        senderId: userId,
        messageType: "file",
        filePath: res.data.filePath,
        no_forward: noForward,
        reply_to: replyMsg?.message_id || null,
      });
    }
    // 3️⃣ DIRECT FILE
    else {
      socket.emit("send-message", {
        chatId: chat.activeChat.chatId,
        senderId: userId,
        receiverId: chat.activeChat.userId,
        messageType: "file",
        filePath: res.data.filePath,
        no_forward: noForward,
        reply_to: replyMsg?.message_id || null,
      });
    }

    setReplyMsg(null);
    setNoForward(false);
  };

  /* HANDLE TYPING */
  const handleTyping = () => {
    if (!chat.activeChat?.chatId) return;

    socket.emit("typing", {
      chatId: chat.activeChat.chatId,
      senderId: user.userId,
    });

    clearTimeout(typingTimeout.current);

    typingTimeout.current = setTimeout(() => {
      socket.emit("stop-typing", {
        chatId: chat.activeChat.chatId,
        senderId: user.userId,
      });
    }, 1200);
  };

  return {
    handleSendClick,
    handleTyping,
    handleFileUpload,
    selectedFile,
    setSelectedFile,
    filePreview,
    setFilePreview,
    noForward,
    setNoForward,
    replyMsg,
    setReplyMsg,
    groups,
    setGroups,
    textRef,
    loadMoreMessages,

    isLoadingMore,
  };
};
