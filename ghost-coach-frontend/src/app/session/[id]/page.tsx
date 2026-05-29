/* src/app/session/[id]/page.tsx - Session Details & AI Improvement Chat */
'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { api, getCurrentUser, getAuthToken } from '@/services/api';
import styles from './session.module.css';

interface ChatDetails {
  id: number;
  title: string;
  createdAt: string;
}

// Locally flat shape for ease of rendering (mapped from backend SessionResponse)
interface SessionDetails {
  id: number;
  title: string;
  sport: string;
  overallScore: number;
  strengths: string[];
  areasToImprove: string[];
  priorityFix: string;
  drillSuggestion: string;
  confidenceLevel: string;
  createdAt: string;
  imageUrl?: string;
  chats: ChatDetails[];
}

interface ChatMessage {
  id: string;
  text: string;
  sender: 'coach' | 'player';
  time: string;
}

// Helper to parse inline styles like **bold**
const parseInlineMarkdown = (text: string): React.ReactNode[] => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

// Clean custom Markdown parser to render safe formatted elements
const renderMarkdown = (text: string) => {
  if (!text) return null;
  const lines = text.split('\n');
  const result: React.ReactNode[] = [];
  let inList = false;
  let listItems: React.ReactNode[] = [];
  
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    
    // Check if it's a header
    if (trimmed.startsWith('### ')) {
      if (inList) {
        result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      result.push(<h3 key={index} className={styles.chatH3}>{parseInlineMarkdown(trimmed.substring(4))}</h3>);
      return;
    }
    if (trimmed.startsWith('## ')) {
      if (inList) {
        result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      result.push(<h2 key={index} className={styles.chatH2}>{parseInlineMarkdown(trimmed.substring(3))}</h2>);
      return;
    }
    if (trimmed.startsWith('# ')) {
      if (inList) {
        result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      result.push(<h1 key={index} className={styles.chatH1}>{parseInlineMarkdown(trimmed.substring(2))}</h1>);
      return;
    }

    // Check if it's a bullet point list item
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      if (!inList) {
        inList = true;
        listItems = [];
      }
      listItems.push(<li key={`li-${index}`} className={styles.chatLi}>{parseInlineMarkdown(trimmed.substring(2))}</li>);
      return;
    }
    
    // Check if it's a numbered list item
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (inList) {
        result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      result.push(<p key={index} className={styles.chatP}><strong>{numMatch[1]}.</strong> {parseInlineMarkdown(numMatch[2])}</p>);
      return;
    }

    // Empty line: close list if open
    if (trimmed === '') {
      if (inList) {
        result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
        inList = false;
        listItems = [];
      }
      result.push(<div key={`br-${index}`} className={styles.chatBreak} />);
      return;
    }

    // Normal line
    if (inList) {
      result.push(<ul key={`list-${index}`} className={styles.chatUl}>{listItems}</ul>);
      inList = false;
      listItems = [];
    }
    result.push(<p key={index} className={styles.chatP}>{parseInlineMarkdown(trimmed)}</p>);
  });

  if (inList) {
    result.push(<ul key="list-end" className={styles.chatUl}>{listItems}</ul>);
  }

  return result;
};

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const viewportRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<any | null>(null);
  const [session, setSession] = useState<SessionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageBlobUrl, setImageBlobUrl] = useState<string | null>(null);
  
  // Chat States
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);

  const fetchedIdRef = useRef<string | null>(null);

  // Authenticate user & load profile
  useEffect(() => {
    if (!id) return;

    // Guard against duplicate fetches for the same ID (due to StrictMode or Next.js hydration)
    if (fetchedIdRef.current === id) return;
    fetchedIdRef.current = id;

    const token = getAuthToken();
    const currentUser = getCurrentUser();

    if (!token || !currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);
    fetchSessionDetails(id, currentUser);
  }, [id]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const fetchSessionDetails = async (sessionId: string, currentUser: any, isSilent: boolean = false) => {
    try {
      if (!isSilent) {
        setLoading(true);
      }
      const data = await api.get(`/api/sessions/${sessionId}`);
      // Map nested SessionResponse DTO to a flat SessionDetails shape
      const flat: SessionDetails = {
        id: data.id,
        title: data.title,
        sport: currentUser.sport,
        overallScore: data.report?.overallScore ?? 0,
        strengths: data.report?.strengths ?? [],
        areasToImprove: data.report?.areasToImprove ?? [],
        priorityFix: data.report?.priorityFix ?? '',
        drillSuggestion: data.report?.drillSuggestion ?? '',
        confidenceLevel: data.report?.confidenceLevel ?? 'Medium',
        createdAt: data.createdAt,
        chats: data.chats ?? [],
      };
      setSession(flat);
      
      if (!isSilent) {
        initializeChat(flat, currentUser);
      }

      // Fetch the stance image as a blob (requires JWT — can't use a plain <img src>)
      fetchSessionImageBlob(data.id);
    } catch (err) {
      console.log('Backend connection failed. Generating sport-tailored fallback mockup details.');
      const fallbackData = getMockSessionDetails(sessionId, currentUser.sport);
      setSession(fallbackData);
      if (!isSilent) {
        initializeChat(fallbackData, currentUser);
      }
      // Use the existing Unsplash imageUrl for mocks
      if (fallbackData.imageUrl) setImageBlobUrl(fallbackData.imageUrl);
    } finally {
      if (!isSilent) {
        setLoading(false);
      }
    }
  };

  const fetchSessionImageBlob = async (sessionId: number) => {
    try {
      const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const token = getAuthToken();
      const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/image`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const blob = await res.blob();
        setImageBlobUrl(URL.createObjectURL(blob));
      }
    } catch {
      // Image fetch failed — no thumbnail will be shown
    }
  };

  // Pre-load initial greetings from AI Coach based on session data
  const initializeChat = (sessionData: SessionDetails, currentUser: any) => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    
    const initialText = `Hi ${currentUser.fullName}! I've loaded your ${sessionData.sport} analysis. We've scored this session a ${sessionData.overallScore}/10. 

Our primary target is the priority fix: ${sessionData.priorityFix}

Let's discuss how to apply the corrective drill or any follow-up questions you have about adjusting your technique!`;

    setMessages([
      {
        id: 'init-msg',
        text: initialText,
        sender: 'coach',
        time: formattedTime
      }
    ]);
  };

  // Generate fallback session data matching user's primary sport
  const getMockSessionDetails = (sessId: string, sport: string): SessionDetails => {
    const now = new Date();
    
    const cricketImages = [
      'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=500&auto=format&fit=crop&q=60',
      'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?w=500&auto=format&fit=crop&q=60'
    ];
    const imageIdx = sessId.endsWith('2') ? 1 : 0;

    const mockDatabases: Record<string, Omit<SessionDetails, 'id' | 'createdAt'>> = {
      Cricket: {
        sport: 'Cricket',
        overallScore: sessId.endsWith('2') ? 6.0 : 8.5,
        strengths: [
          'Strong elbow alignment, pointing straight back towards the bowler on lift.',
          'Feet are planted securely, establishing a firm center of gravity.',
          'Shoulders are squared, helping maintain straight bat lines.'
        ],
        areasToImprove: [
          'Backlift is drifting slightly wide towards gully, delaying your forward bat sweep.',
          'Front foot is staying static and not reaching forward to meet the pitch of the ball.',
          'Body weight is leaning slightly backward, raising the trajectory risk on drives.'
        ],
        priorityFix: sessId.endsWith('2') 
          ? 'Align your backlift path straight over the stumps rather than drifting towards gully.'
          : 'Focus on stepping your front foot closer to the ball to eliminate the bat-pad gap.',
        drillSuggestion: 'Underarm Drive Controls: Have a partner throw soft underarm balls. Step forward, keeping your head over the bounce, and drive the ball flat along the ground.',
        confidenceLevel: 'High',
        imageUrl: cricketImages[imageIdx]
      },
      Football: {
        sport: 'Football',
        overallScore: 7.5,
        strengths: [
          'Plant foot placed directly beside the ball, creating a solid focal pivot.',
          'Striking knee is bent correctly over the ball at the impact frame.',
          'Core muscles are locked, preventing lateral posture sway.'
        ],
        areasToImprove: [
          'Chest is leaning backwards too early, lifting the kick trajectory.',
          'Rotational hip swing is slightly restricted, limiting velocity.',
          'Striking foot is slightly rotated, causing unintended sideways rotation.'
        ],
        priorityFix: 'Lean your chest slightly forward at contact to keep shots driven low.',
        drillSuggestion: 'Wall Lace-Strikes: Kick a ball against a wall from 5m. Force your body to lean forward, driving with your laces, targeting the bottom section of the wall.',
        confidenceLevel: 'High',
        imageUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500&auto=format&fit=crop&q=60'
      },
      Basketball: {
        sport: 'Basketball',
        overallScore: 7.8,
        strengths: [
          'Nice vertical extension and wrist release angle at the jump peak.',
          'Shoulders are squared nicely to the basket rim.',
          'Leg load is balanced and consistent.'
        ],
        areasToImprove: [
          'Shooting elbow flares slightly outward, distorting horizontal accuracy.',
          'Release flick is slightly premature before reaching the highest jump apex.',
          'Guide hand fingers remain tense, scraping the side of the ball.'
        ],
        priorityFix: 'Tuck your shooting elbow directly in line with your shoulder and target rim.',
        drillSuggestion: 'One-Handed Basket Feeds: Practice shooting 1-handed shots from 1m out. This naturally forces the elbow tuck and straight path release.',
        confidenceLevel: 'High',
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=500&auto=format&fit=crop&q=60'
      },
      Badminton: {
        sport: 'Badminton',
        overallScore: 8.0,
        strengths: [
          'High overhead contact extension, catching the shuttle at peak height.',
          'Excellent non-racket hand guidance for posture balance.',
          'Quick recovery footwork stepping back to center court.'
        ],
        areasToImprove: [
          'Wrist action is rigid, restricting rotational whip power.',
          'Shoulders are slightly hunched, limiting reach radius.',
          'Strike contact is slightly behind the head instead of out front.'
        ],
        priorityFix: 'Relax racket grip and snap your wrist sharply exactly at peak height contact.',
        drillSuggestion: 'Overhead Wall-Tosses: Practice tossing shuttlecocks/balls up and snapping them down towards a floor targets with high reach extensions.',
        confidenceLevel: 'Medium',
        imageUrl: 'https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=500&auto=format&fit=crop&q=60'
      }
    };

    const details = mockDatabases[sport] || mockDatabases['Cricket'];
    return {
      ...details,
      id: Number(sessId),
      createdAt: now.toISOString(),
      chats: [
        {
          id: 101,
          title: 'Footwork Discussion',
          createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 102,
          title: 'Corrective Drills Q&A',
          createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString()
        }
      ]
    } as SessionDetails;
  };

  const loadChatMessages = async (chatId: number) => {
    try {
      setLoading(true);
      const data = await api.get(`/api/chats/${chatId}/messages`);
      if (Array.isArray(data)) {
        const mapped = data.map((msg: any) => {
          const messageTime = new Date(msg.createdAt).toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
          });
          return {
            id: `msg-${msg.id}`,
            text: msg.messageText,
            sender: msg.sender === 'player' ? 'player' : 'coach',
            time: messageTime,
          };
        });
        setMessages(mapped);
        setActiveChatId(chatId);
      }
    } catch (err) {
      console.error('Failed to load chat messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const playerText = inputText.trim();
    setInputText('');
    
    const now = new Date();
    const formattedTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

    // Append Player Message
    const playerMsg: ChatMessage = {
      id: `player-msg-${Date.now()}`,
      text: playerText,
      sender: 'player',
      time: formattedTime
    };

    setMessages((prev) => [...prev, playerMsg]);
    setIsTyping(true);

    try {
      // API Chat call
      const payload: any = { message: playerText };
      if (activeChatId) {
        payload.chatId = activeChatId;
      }
      const data = await api.post(`/api/sessions/${id}/chat`, payload);
      
      if (data.chatId) {
        setActiveChatId(data.chatId);
        // Refresh session details to include the newly created chat in the history list if it was the first message
        if (!activeChatId) {
          fetchSessionDetails(id, user, true);
        }
      }
      
      const coachMsg: ChatMessage = {
        id: `coach-msg-${Date.now()}`,
        text: data.reply || data.message || 'I have updated your training log.',
        sender: 'coach',
        time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages((prev) => [...prev, coachMsg]);
    } catch (err) {
      console.log('Failed to connect to chat API. Generating sport-specific coach simulated reply.');
      
      // Simulate typing delay
      setTimeout(() => {
        const coachReply = getSimulatedCoachReply(playerText);
        const coachMsg: ChatMessage = {
          id: `coach-msg-${Date.now()}`,
          text: coachReply,
          sender: 'coach',
          time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, coachMsg]);
        setIsTyping(false);
      }, 1500);
      return;
    }
    setIsTyping(false);
  };

  // Rule-based mock chatbot coach response
  const getSimulatedCoachReply = (msg: string): string => {
    const text = msg.toLowerCase();
    const sport = session?.sport || 'Cricket';

    // Warm-up/pre-training keywords
    if (text.includes('warm') || text.includes('stretch') || text.includes('prepare')) {
      return `For ${sport}, I recommend a 10-minute dynamic warm-up:
1. Arm circles and shoulder rotations (1 minute)
2. Lunges and lateral steps (2 minutes to open the groin/hips)
3. Light jog followed by high-knees (2 minutes)
4. ${sport === 'Cricket' || sport === 'Badminton' ? 'Wrist rolls and grip releases' : 'Leg swings and ankle locks'} (2 minutes)

This will ensure muscle fibers are loaded and elastic before you test your stance adjustments!`;
    }

    // Drill/exercise keywords
    if (text.includes('drill') || text.includes('exercise') || text.includes('practice') || text.includes('how to do')) {
      return `To properly practice the correction, break it down:
1. Shadow practice: Do 20 repetitions of the stance motion without a ball/shuttle. Focus entirely on that priority fix: ${session?.priorityFix}
2. Slow-motion: Record yourself at 0.5x speed performing the strike. Ensure your joints are aligning correctly.
3. Target repetitions: Graduate to full speed and do 3 sets of 15 repetitions daily.

Consistency builds muscle memory. Keep at it!`;
    }

    // Specific sport joint angles/posture mechanics
    if (text.includes('elbow') || text.includes('arm') || text.includes('knee') || text.includes('head') || text.includes('foot') || text.includes('wrist')) {
      return `Good mechanical question. In ${sport}, joint alignment is key to power transfer. 
When your stance is correct, the kinetic chain transfers energy from your feet through the hips and out the shoulders. 
Make sure your head stays level, pointing your eyes directly at target line. Keep the core tight to avoid leaks in rotational energy.`;
    }

    // Default coaching encouragement
    return `That's a solid point. Technical adjustments take repetition. 
My recommendation is to try this drill: ${session?.drillSuggestion} during your next practice session. 

Take a video/photo of your posture next week and upload it so we can compare and verify your progress! Let me know if you want detailed steps for any other part of the stance.`;
  };

  const getScoreClass = (score: number) => {
    if (score >= 8.0) return `${styles.scoreCircle} ${styles.scoreExcellent}`;
    if (score >= 6.0) return `${styles.scoreCircle} ${styles.scoreGood}`;
    return `${styles.scoreCircle} ${styles.scoreWarning}`;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div style={{ textAlign: 'center', padding: '5rem' }}>
          <h2>Loading Session Details...</h2>
          <div className="shimmer" style={{ height: '4px', width: '200px', background: 'var(--border-color)', margin: '1.5rem auto', overflow: 'hidden', position: 'relative' }}>
            <div style={{ height: '100%', width: '50%', background: 'hsl(var(--primary-color))', position: 'absolute', animation: 'shimmer 1.5s infinite linear' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Link href="/dashboard" className={styles.backLink}>
        <span>←</span> Back to Dashboard
      </Link>

      {session && (
        <div className={styles.layoutGrid}>
          {/* Left Column: Report Card details */}
          <div className={`${styles.reportPanel} glass-panel neon-glow-primary`}>
            {imageBlobUrl && (
              <div className={styles.imageWrapper}>
                <img src={imageBlobUrl} alt="Athlete Stance Snapshot" className={styles.stanceImage} />
              </div>
            )}

            <div className={styles.headerRow}>
              <div className={styles.headerText}>
                <h1 className={styles.title}>{session.title || `${session.sport} Coaching Report`}</h1>
                <span className={styles.metaText}>
                  Session ID: <strong>{session.id}</strong> • Confidence: <strong>{session.confidenceLevel}</strong>
                </span>
              </div>
              <div className={getScoreClass(session.overallScore)}>
                {session.overallScore.toFixed(1)}
              </div>
            </div>

            <div className={styles.bulletGrid}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 className={styles.blockTitle} style={{ color: 'hsl(var(--success-color))' }}>✓ Strengths</h3>
                <ul className={styles.bulletList}>
                  {session.strengths.map((str, idx) => (
                    <li key={idx} className={`${styles.bulletItem} ${styles.strengthItem}`}>
                      {str}
                    </li>
                  ))}
                </ul>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 className={styles.blockTitle} style={{ color: 'hsl(var(--warning-color))' }}>⚠ Improvements</h3>
                <ul className={styles.bulletList}>
                  {session.areasToImprove.map((imp, idx) => (
                    <li key={idx} className={`${styles.bulletItem} ${styles.improveItem}`}>
                      {imp}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.fixPanel}>
              <span className={styles.panelLabel}>Priority Correction</span>
              <p className={styles.panelContent}>{session.priorityFix}</p>
            </div>

            <div className={styles.drillPanel}>
              <span className={`${styles.panelLabel} ${styles.drillLabel}`}>Coaching Drill Recommendation</span>
              <p className={styles.panelContent} style={{ fontWeight: 400, fontSize: '0.9rem' }}>
                {session.drillSuggestion}
              </p>
            </div>
          </div>

          {/* Right Column: AI Coaching Chat & Chat History */}
          <div className={styles.rightColumn}>
            <div className={`${styles.chatPanel} glass-panel`}>
              <div className={styles.chatHeader}>
                <div className={styles.coachAvatar}>🤖</div>
                <div className={styles.chatTitleText}>
                  <span className={styles.chatTitle}>AI Coach Assistant</span>
                  <span className={styles.chatStatus}>Online • Session Expert</span>
                </div>
              </div>

              <div className={styles.messageViewport} ref={viewportRef}>
                {messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={`${styles.msgRow} ${msg.sender === 'coach' ? styles.msgCoach : styles.msgPlayer}`}
                  >
                    <div className={`${styles.bubble} ${msg.sender === 'coach' ? styles.bubbleCoach : styles.bubblePlayer}`}>
                      {msg.sender === 'coach' ? (
                        <div className={styles.coachMarkdown}>{renderMarkdown(msg.text)}</div>
                      ) : (
                        <p style={{ whiteSpace: 'pre-line' }}>{msg.text}</p>
                      )}
                      <span className={styles.msgTime}>{msg.time}</span>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className={`${styles.msgRow} ${styles.msgCoach}`}>
                    <div className={`${styles.bubble} ${styles.bubbleCoach} ${styles.typingBubble}`}>
                      <div className={styles.dot} />
                      <div className={styles.dot} />
                      <div className={styles.dot} />
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendMessage} className={styles.chatInputForm}>
                <input
                  className={styles.chatInput}
                  type="text"
                  placeholder="Ask about fixing your posture, drills, or warmups..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={isTyping}
                />
                <button 
                  className={styles.sendBtn} 
                  type="submit" 
                  disabled={isTyping || !inputText.trim()}
                >
                  ➔
                </button>
              </form>
            </div>

            {/* Chat History Panel */}
            <div className={`${styles.historyPanel} glass-panel`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>
                <h3 className={styles.historyPanelTitle} style={{ borderBottom: 'none', paddingBottom: 0, margin: 0 }}>💬 Chat History</h3>
                <button 
                  onClick={() => {
                    setActiveChatId(null);
                    initializeChat(session, user);
                  }}
                  className={styles.newChatBtn}
                >
                  ➕ New Chat
                </button>
              </div>
              {session.chats && session.chats.length > 0 ? (
                <div className={styles.chatList}>
                  {session.chats.map((chat) => (
                    <div 
                      key={chat.id} 
                      className={`${styles.chatListItem} ${activeChatId === chat.id ? styles.chatListItemActive : ''}`}
                      onClick={() => loadChatMessages(chat.id)}
                    >
                      <span className={styles.chatItemTitle}>{chat.title || `Chat #${chat.id}`}</span>
                      <span className={styles.chatItemDate}>
                        {new Date(chat.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.noHistoryText}>No past chats related to this session.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
