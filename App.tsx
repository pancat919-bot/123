import React, { useState, useEffect } from 'react';
import { ServerSidebar } from './components/ServerSidebar';
import { ChannelSidebar } from './components/ChannelSidebar';
import { ChatArea } from './components/ChatArea';
import { UserList } from './components/UserList';
import { LoginPage } from './components/Auth/LoginPage';
import { RegisterPage } from './components/Auth/RegisterPage';
import { CreateServerModal } from './components/Modals/CreateServerModal';
import { CreateChannelModal } from './components/Modals/CreateChannelModal';
import { Message, Server, User } from './types';
import { generateBotResponse } from './services/geminiService';
import { db } from './services/db';

type AuthScreen = 'login' | 'register';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');
  
  const [activeServerId, setActiveServerId] = useState<string>('');
  const [activeChannelId, setActiveChannelId] = useState<string>('');
  const [showUserList, setShowUserList] = useState(true);
  
  const [servers, setServers] = useState<Server[]>([]);
  const [activeServerMembers, setActiveServerMembers] = useState<User[]>([]);
  const [channelMessages, setChannelMessages] = useState<(Message & { sender: User })[]>([]);

  // Modals
  const [showCreateServer, setShowCreateServer] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Initialize App on Load
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      const user = await db.getCurrentUser();
      if (user) {
        setCurrentUser(user);
        await loadAppData();
      }
      setIsLoading(false);
    };
    init();
  }, []);

  // Effect to load messages when channel changes
  useEffect(() => {
    if (activeChannelId) {
      db.getMessages(activeChannelId).then(setChannelMessages);
    }
  }, [activeChannelId]);

  // Effect to load server members when server changes
  useEffect(() => {
    if (activeServerId) {
      const fetchMembers = async () => {
        const server = servers.find(s => s.id === activeServerId);
        if (server) {
          // Optimization: In real app, server.memberIds usually just references.
          // For now we fetch them.
          const members = await db.getUsersByIds(server.memberIds);
          setActiveServerMembers(members);
        }
      };
      fetchMembers();
    }
  }, [activeServerId, servers]);

  const loadAppData = async () => {
    const allServers = await db.getServers();
    setServers(allServers);
    
    if (allServers.length > 0 && !activeServerId) {
      selectServer(allServers[0]);
    } else if (allServers.length === 0) {
      setActiveServerId('');
      setActiveChannelId('');
    }
  };

  const selectServer = (server: Server) => {
    setActiveServerId(server.id);
    if (server.channels.length > 0) {
      const firstText = server.channels.find(c => c.type === 'text') || server.channels[0];
      setActiveChannelId(firstText.id);
    } else {
      setActiveChannelId('');
    }
  };

  const handleLoginSuccess = async () => {
    const user = await db.getCurrentUser();
    setCurrentUser(user);
    await loadAppData();
  };

  const handleLogout = () => {
    db.logout();
    setCurrentUser(null);
    setAuthScreen('login');
    setActiveServerId('');
    setActiveChannelId('');
  };

  const handleCreateServer = async (name: string) => {
    if (!currentUser) return;
    const newServer = await db.createServer(name, currentUser.id);
    const updatedServers = await db.getServers();
    setServers(updatedServers);
    // Find the new server object in the updated list to ensure consistency
    const created = updatedServers.find(s => s.id === newServer.id);
    if (created) selectServer(created);
  };

  const handleCreateChannel = async (name: string, type: 'text' | 'voice') => {
    if (activeServerId && targetCategoryId) {
       const newChannel = await db.createChannel(activeServerId, targetCategoryId, name, type);
       const updatedServers = await db.getServers();
       setServers(updatedServers);
       setActiveChannelId(newChannel.id);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!currentUser || !activeChannelId) return;

    // Save to DB
    await db.createMessage(activeChannelId, text, currentUser.id);
    
    // Refresh local state
    const updatedMsgs = await db.getMessages(activeChannelId);
    setChannelMessages(updatedMsgs);

    // AI Logic (Only triggers if there are other members who are bots)
    const activeServer = servers.find(s => s.id === activeServerId);
    if (activeServer && activeChannelId) {
      const availableResponders = activeServerMembers.filter(m => m.id !== currentUser.id && m.isBot);
      
      if (availableResponders.length > 0) {
        const responder = availableResponders[Math.floor(Math.random() * availableResponders.length)];
        const channelContext = `Server: ${activeServer.name}, Channel: #${activeServer.channels.find(c => c.id === activeChannelId)?.name}.`;
           
        try {
          const responseText = await generateBotResponse(
            updatedMsgs, 
            text,
            responder,
            channelContext
          );

          // Note: Bot response delay handling is purely client side visual, 
          // but we save to DB after delay.
          setTimeout(async () => {
            await db.createMessage(activeChannelId, responseText, responder.id);
            const afterBotMsgs = await db.getMessages(activeChannelId);
            setChannelMessages(afterBotMsgs);
          }, 1500 + Math.random() * 2000);
             
        } catch (e) {
          console.error("AI Generation failed", e);
        }
      }
    }
  };

  if (isLoading) {
    return <div className="w-screen h-screen bg-[#313338] flex items-center justify-center text-white">Loading...</div>;
  }

  if (!currentUser) {
    if (authScreen === 'login') {
      return (
        <LoginPage 
          onLoginSuccess={handleLoginSuccess} 
          onSwitchToRegister={() => setAuthScreen('register')} 
        />
      );
    } else {
      return (
        <RegisterPage 
          onRegisterSuccess={handleLoginSuccess}
          onSwitchToLogin={() => setAuthScreen('login')}
        />
      );
    }
  }

  const activeServer = servers.find(s => s.id === activeServerId);
  const activeChannel = activeServer?.channels.find(c => c.id === activeChannelId);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-discord-dark font-sans text-discord-text-normal">
      {/* 1. Server List */}
      <ServerSidebar 
        servers={servers} 
        activeServerId={activeServerId} 
        onSelectServer={(id) => {
          if (!id) {
            setActiveServerId('');
            setActiveChannelId('');
          } else {
            const srv = servers.find(s => s.id === id);
            if (srv) selectServer(srv);
          }
        }}
        onLogout={handleLogout}
        onCreateServer={() => setShowCreateServer(true)}
      />

      {/* 2. Content Area */}
      {activeServer ? (
        <>
          <ChannelSidebar 
            server={activeServer} 
            activeChannelId={activeChannelId} 
            onSelectChannel={setActiveChannelId}
            currentUser={currentUser}
            onCreateChannel={(catId) => {
              setTargetCategoryId(catId);
              setShowCreateChannel(true);
            }}
          />
          {activeChannel ? (
            <ChatArea 
              server={activeServer}
              channel={activeChannel}
              messages={channelMessages}
              onSendMessage={handleSendMessage}
              showUserList={showUserList}
              onToggleUserList={() => setShowUserList(!showUserList)}
              currentUser={currentUser}
            />
          ) : (
             <div className="flex-1 bg-discord-dark flex items-center justify-center text-discord-text-muted">
               Select a channel
             </div>
          )}
          {showUserList && (
            <UserList members={activeServerMembers} />
          )}
        </>
      ) : (
        /* Home / Empty State */
        <div className="flex-1 bg-discord-darker flex flex-col items-center justify-center text-center">
          <div className="bg-[#2B2D31] p-8 rounded-lg max-w-md shadow-lg">
             <div className="w-24 h-24 bg-discord-blurple rounded-full mx-auto flex items-center justify-center mb-6">
               <svg className="w-14 h-14 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
               </svg>
             </div>
             <h2 className="text-2xl font-bold text-white mb-2">Create your first server</h2>
             <p className="text-discord-text-muted mb-6">
               Your server is where you and your friends hang out. Make yours and start talking.
             </p>
             <button 
               onClick={() => setShowCreateServer(true)}
               className="bg-[#5865F2] hover:bg-[#4752C4] text-white px-8 py-3 rounded font-medium transition-colors"
             >
               Create My Own
             </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showCreateServer && (
        <CreateServerModal 
          onClose={() => setShowCreateServer(false)} 
          onCreate={handleCreateServer} 
        />
      )}
      {showCreateChannel && (
        <CreateChannelModal 
          onClose={() => setShowCreateChannel(false)} 
          onCreate={handleCreateChannel} 
        />
      )}
    </div>
  );
};

export default App;
