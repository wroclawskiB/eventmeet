export interface MessageResponse {
  id: string;
  body: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ChatSummary {
  id: string;
  otherUser: {
    id: string;
    name: string;
    email: string;
  };
  lastMessage: MessageResponse | null;
  createdAt: string;
}
