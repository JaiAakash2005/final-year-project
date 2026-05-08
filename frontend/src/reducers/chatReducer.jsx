export const initialChatState = {
  activeChat: null,
  messages: [],
  input: "",
  typingUsers: {},
};

export function chatReducer(state, action) {
  switch (action.type) {
    case "SET_ACTIVE_CHAT":
      console.log("ACTIVE CHAT:", state.activeChat);
      if (
        state.activeChat &&
        action.payload &&
        ((!action.payload.isGroup &&
          state.activeChat.chatId === action.payload.chatId) ||
          (action.payload.isGroup &&
            state.activeChat.groupKey === action.payload.groupKey))
      ) {
        return state;
      }

      return {
        ...state,
        activeChat: action.payload,
        messages: [],
      };

    case "SET_MESSAGES":
      return { ...state, messages: action.payload };

    case "ADD_MESSAGE":
      return { ...state, messages: [...state.messages, action.payload] };

    case "SET_INPUT":
      return { ...state, input: action.payload };
    case "PREPEND_MESSAGES":
      return {
        ...state,
        messages: [...action.payload, ...state.messages],
      };

    case "SET_TYPING": {
      const { chatId, userId, value } = action;

      const current = state.typingUsers[chatId] || [];

      let updated;

      if (value) {
        // add user if not already there
        updated = current.includes(userId) ? current : [...current, userId];
      } else {
        // remove user
        updated = current.filter((id) => id !== userId);
      }

      return {
        ...state,
        typingUsers: {
          ...state.typingUsers,
          [chatId]: updated,
        },
      };
    }
    case "UPDATE_ACTIVE_CHAT_NAME":
      return {
        ...state,
        activeChat:
          state.activeChat?.userId === action.payload.userId
            ? { ...state.activeChat, name: action.payload.name }
            : state.activeChat,
      };

    case "UPDATE_MESSAGE_STATUS":
      return {
        ...state,
        messages: state.messages.map((m) =>
          action.payload.chatId
            ? { ...m, status: action.payload.status }
            : m.message_id === action.payload.messageId
              ? { ...m, status: action.payload.status }
              : m,
        ),
      };

    case "MARK_CHAT_SEEN":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.status !== "seen" ? { ...m, status: "seen" } : m,
        ),
      };

    default:
      return state;
  }
}
