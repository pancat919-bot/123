
import { Server, User } from './types';

export const CURRENT_USER: User = {
  id: 'current-user',
  username: 'You',
  avatar: 'https://picsum.photos/id/64/200/200',
  status: 'online',
  discriminator: '9999'
};

export const MOCK_USERS: User[] = [
  { id: '1', username: 'Midjourney Bot', avatar: 'https://picsum.photos/id/23/200/200', status: 'online', discriminator: '0000', isBot: true, color: '#5865F2' },
  { id: '2', username: 'Clyde', avatar: 'https://picsum.photos/id/10/200/200', status: 'online', discriminator: '0001', isBot: true },
  { id: '3', username: 'GamerOne', avatar: 'https://picsum.photos/id/100/200/200', status: 'dnd', discriminator: '4821', color: '#E91E63' },
  { id: '4', username: 'DevGuru', avatar: 'https://picsum.photos/id/200/200/200', status: 'idle', discriminator: '8812', color: '#F1C40F' },
  { id: '5', username: 'DesignerX', avatar: 'https://picsum.photos/id/300/200/200', status: 'offline', discriminator: '1234' },
  { id: '6', username: 'RandomUser', avatar: 'https://picsum.photos/id/400/200/200', status: 'offline', discriminator: '5555' },
];

export const MOCK_SERVERS: Server[] = [
  {
    id: 'server-1',
    name: 'Midjourney',
    icon: 'https://picsum.photos/id/900/200/200',
    memberIds: [...MOCK_USERS, CURRENT_USER].map(u => u.id),
    categories: [
      { id: 'cat-1', name: 'Information', channelIds: ['c1', 'c2'] },
      { id: 'cat-2', name: 'General', channelIds: ['c3', 'c4'] },
      { id: 'cat-3', name: 'Voice Channels', channelIds: ['v1', 'v2'] }
    ],
    channels: [
      { id: 'c1', name: 'announcements', type: 'announcement' },
      { id: 'c2', name: 'rules', type: 'text' },
      { id: 'c3', name: 'general', type: 'text' },
      { id: 'c4', name: 'prompt-chat', type: 'text' },
      { id: 'v1', name: 'Lounge', type: 'voice' },
      { id: 'v2', name: 'Gaming', type: 'voice' },
    ]
  },
  {
    id: 'server-2',
    name: 'React Developers',
    icon: 'https://picsum.photos/id/800/200/200',
    memberIds: [MOCK_USERS[3], MOCK_USERS[5], CURRENT_USER].map(u => u.id),
    categories: [
      { id: 'cat-dev-1', name: 'Development', channelIds: ['react-general', 'help'] }
    ],
    channels: [
      { id: 'react-general', name: 'general', type: 'text' },
      { id: 'help', name: 'help-react', type: 'text' }
    ]
  },
  {
    id: 'server-3',
    name: 'Gaming Lounge',
    icon: null, // Should show acronym GL
    memberIds: MOCK_USERS.map(u => u.id),
    categories: [{ id: 'g-1', name: 'Lobby', channelIds: ['g-gen']}],
    channels: [{ id: 'g-gen', name: 'general', type: 'text' }]
  }
];
