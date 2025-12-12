export interface User {
  id: string;
  username: string;
  email?: string; // Added for auth
  password?: string; // Added for auth simulation
  avatar: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  discriminator: string;
  isBot?: boolean;
  color?: string;
}

export interface Message {
  id: string;
  content: string;
  senderId: string; // Changed to ID for DB normalization
  timestamp: string; // Stored as ISO string in JSON
  channelId: string;
  attachments?: string[];
}

export interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'announcement';
  categoryId?: string;
}

export interface Category {
  id: string;
  name: string;
  channelIds: string[];
}

export interface Server {
  id: string;
  name: string;
  icon: string | null;
  channels: Channel[];
  categories: Category[];
  memberIds: string[]; // Changed to IDs for DB normalization
}

export interface AuthResponse {
  user: User;
  token: string;
}
