import API from "../api";

/**
 * Create a new chat
 */
export const createChatApi = (data = {}) => {
  return API.post("/chats", data);
};

/**
 * Get all chats of the logged-in user
 */
export const getChatsApi = () => {
  return API.get("/chats");
};

/**
 * Get a single chat with its messages
 */
export const getChatApi = (chatId) => {
  return API.get(`/chats/${chatId}`);
};

/**
 * Send a message inside a chat
 */
export const sendMessageApi = (chatId, content) => {
  return API.post(`/chats/${chatId}/messages`, {
    content,
  });
};

/**
 * Delete a chat
 */
export const deleteChatApi = (chatId) => {
  return API.delete(`/chats/${chatId}`);
};