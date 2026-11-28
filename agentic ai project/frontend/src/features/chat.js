import api from "@/api";

export const sendMessageApi = async ({ message, threadId, selectedServices = [] }) => {
  const response = await api.post("/api/chat", {
    message,
    ...(threadId ? { threadId } : {}),
    selectedServices,
  });

  return response.data.data;
};

export const agentChat = async ({ message, threadId, agentId, selectedServices }) => {
  const response = await api.post("/api/agent-chat", {
    message,
    ...(threadId ? { threadId } : {}),
    agentId,
    ...(selectedServices !== undefined ? { selectedServices } : {}),
  });

  return response.data.data;
};

// Approve or reject an email
export const approveEmailApi = async ({ agentId, threadId, approved, selectedServices, email }) => {
  const response = await api.post("/api/agent-chat/approve-email", {
    agentId,
    threadId,
    approved,
    ...(email ? { email } : {}),
    ...(selectedServices !== undefined ? { selectedServices } : {}),
  });

  return response.data.data;
};

export const approveChatActionApi = async ({ threadId, approved, selectedServices = [], email }) => {
  const response = await api.post("/api/chat/approve", {
    threadId,
    approved,
    selectedServices,
    ...(email ? { email } : {}),
  });

  return response.data.data;
};
