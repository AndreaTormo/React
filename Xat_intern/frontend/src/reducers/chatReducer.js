export const initialChatState = {
  users: [],
  onlineUsers: [],
  selectedUser: null,
  messages: [],
  unread: {},
  loadingUsers: true,
  loadingMessages: false
};

export function chatReducer(state, action) {
  switch (action.type) {
    case "SET_USERS":
      return { ...state, users: action.users, loadingUsers: false };
    case "SET_ONLINE":
      return { ...state, onlineUsers: action.userIds };
    case "SELECT_USER":
      return {
        ...state,
        selectedUser: action.user,
        messages: [],
        loadingMessages: Boolean(action.user),
        unread: action.user ? { ...state.unread, [action.user.id]: 0 } : state.unread
      };
    case "SET_MESSAGES":
      return { ...state, messages: action.messages, loadingMessages: false };
    case "ADD_MESSAGE": {
      if (state.messages.some((message) => message._id === action.message._id)) return state;
      const selectedId = state.selectedUser?.id;
      const currentUserId = action.currentUserId;
      const isCurrentConversation =
        selectedId &&
        ((action.message.sender?._id === currentUserId &&
          action.message.receiver?._id === selectedId) ||
          (action.message.sender?._id === selectedId &&
            action.message.receiver?._id === currentUserId));
      if (isCurrentConversation) {
        return { ...state, messages: [...state.messages, action.message] };
      }
      if (action.message.receiver?._id === currentUserId) {
        const senderId = action.message.sender?._id;
        return {
          ...state,
          unread: { ...state.unread, [senderId]: (state.unread[senderId] || 0) + 1 }
        };
      }
      return state;
    }
    case "MARK_READ": {
      const readIds = new Set(action.messageIds);
      return {
        ...state,
        messages: state.messages.map((message) =>
          readIds.has(message._id) ? { ...message, read: true, readAt: action.readAt } : message
        ),
        unread: action.senderId
          ? { ...state.unread, [action.senderId]: 0 }
          : state.unread
      };
    }
    case "SET_UNREAD":
      return {
        ...state,
        unread: { ...state.unread, [action.senderId]: action.count }
      };
    default:
      return state;
  }
}
