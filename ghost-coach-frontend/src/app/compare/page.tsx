/* src/app/compare/page.tsx - Session Stance Comparison & Progress Analytics */
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, getCurrentUser, getAuthToken } from '@/services/api';
import styles from './compare.module.css';

interface Session {
  id: string;
  sport: string;
  overallScore: number;
  priorityFix: string;
  drillSuggestion: string;
  confidenceLevel: string;
  createdAt: string;
}

export default function ComparePage() {
  const router = useRouter();
  const [user, setUser] = useState<any | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection states
  const [sessionAId, setSessionAId] = useState<string>('');
  const [sessionBId, setSessionBId] = useState<string>('');
  
  const [isDemoMode, setIsDemoMode] = useState(false);

  const hasFetchedRef = React.useRef(false);

  // Authenticate user & load profile
  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    const token = getAuthToken();
    const currentUser = getCurrentUser();

    if (!token || !currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);
    fetchSessions(currentUser);
  }, []);

  const fetchSessions = async (currentUser: any) => {
    try {
      setLoading(true);
      const data = await api.get('/api/sessions');
      const sessionsList = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : null);
      if (sessionsList && sessionsList.length > 0) {
        setSessions(sessionsList);
        initializeSelections(sessionsList);
      } else {
        throw new Error('No sessions found');
      }
    } catch (err) {
      console.log('Failed connecting to backend API. Instantiating mock comparison database.');
      setIsDemoMode(true);
      const mockList = getMockSessions(currentUser.sport);
      setSessions(mockList);
      initializeSelections(mockList);
    } finally {
      setLoading(false);
    }
  };

  const initializeSelections = (list: Session[]) => {
    if (list.length >= 2) {
      // Set Session A as older, Session B as newer (most recent)
      // Assuming list is sorted newest first
      setSessionAId(list[1].id);
      setSessionBId(list[0].id);
    } else if (list.length === 1) {
      setSessionAId(list[0].id);
      setSessionBId(list[0].id);
    }
  };

  // Sport-specific mock history generator for comparison mapping
  const getMockSessions = (sport: string): Session[] => {
    const now = new Date();
    const templates: Record<string, Omit<Session, 'id' | 'createdAt'>[]> = {
      Cricket: [
        {
          sport: 'Cricket',
          overallScore: 8.5,
          priorityFix: 'Slightly lean forward more during the drive to keep the ball grounded.',
          drillSuggestion: 'Underarm Drive controls.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Cricket',
          overallScore: 7.2,
          priorityFix: 'Head is falling slightly to the off-side. Focus on keeping your nose over the ball.',
          drillSuggestion: 'Balance Stick Drives.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Cricket',
          overallScore: 6.0,
          priorityFix: 'Your backlift is pointing too wide towards gully. Align it straight over the stumps.',
          drillSuggestion: 'Fence Backlift shadow drill.',
          confidenceLevel: 'Medium'
        }
      ],
      Football: [
        {
          sport: 'Football',
          overallScore: 9.0,
          priorityFix: 'Excellent shooting lock, but maintain chest posture over the ball to prevent ballooning.',
          drillSuggestion: 'Wall low strikes.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Football',
          overallScore: 7.8,
          priorityFix: 'Striking foot ankle is slightly loose on contact. Focus on locking it completely.',
          drillSuggestion: 'Weighted bands ankle flex.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Football',
          overallScore: 5.5,
          priorityFix: 'Your plant foot is placed too far behind the ball, leading to weak under-powered lift.',
          drillSuggestion: 'Plant foot target stepping.',
          confidenceLevel: 'High'
        }
      ],
      Basketball: [
        {
          sport: 'Basketball',
          overallScore: 8.8,
          priorityFix: 'Excellent release, but remember to hold the follow-through flick index finger down.',
          drillSuggestion: 'Cookie jar hold drills.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Basketball',
          overallScore: 7.8,
          priorityFix: 'Your elbow is flaring slightly outward on release. Tuck it in line with the rim.',
          drillSuggestion: 'One handed form shots.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Basketball',
          overallScore: 6.2,
          priorityFix: 'Your landing foot placement is unbalanced. Square your shoulders to the basket.',
          drillSuggestion: 'Drop step jump stops.',
          confidenceLevel: 'Medium'
        }
      ],
      Badminton: [
        {
          sport: 'Badminton',
          overallScore: 8.2,
          priorityFix: 'Solid high contact smash, but follow-through should finish across your body.',
          drillSuggestion: 'Smash and step-back shadows.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Badminton',
          overallScore: 7.0,
          priorityFix: 'Hit the shuttle slightly further in front of your body rather than right over your head.',
          drillSuggestion: 'Toss-forward overhead smash drops.',
          confidenceLevel: 'High'
        },
        {
          sport: 'Badminton',
          overallScore: 5.0,
          priorityFix: 'Wrist is too stiff on the high-serve prep. Relax the grip to allow whip action.',
          drillSuggestion: 'High-serve wrist flicking.',
          confidenceLevel: 'Low'
        }
      ]
    };

    const tmpls = templates[sport] || templates['Cricket'];
    return tmpls.map((tmpl, idx) => {
      // Generates timestamps starting from 6 days ago, in 3-day steps
      const pastDate = new Date(now.getTime() - (2 - idx) * 3 * 24 * 60 * 60 * 1000);
      return {
        id: `compare-mock-${idx + 1}`,
        createdAt: pastDate.toISOString(),
        ...tmpl
      };
    }).reverse(); // newest first
  };

  const getSessionById = (sessId: string) => {
    return sessions.find(s => s.id === sessId) || null;
  };

  const sessionA = getSessionById(sessionAId);
  const sessionB = getSessionById(sessionBId);

  // Compute Delta Metrics
  const scoreDelta = sessionA && sessionB ? (sessionB.overallScore - sessionA.overallScore) : 0;
  const isImprovement = scoreDelta >= 0;

  const getScoreCircleClass = (score: number) => {
    if (score >= 8.0) return `${styles.scoreCircle} ${styles.scoreExcellent}`;
    if (score >= 6.0) return `${styles.scoreCircle} ${styles.scoreGood}`;
    return `${styles.scoreCircle} ${styles.scoreWarning}`;
  };

  // Sort sessions oldest to newest for chronological chart plotting
  const chronologicalSessions = [...sessions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Render SVG points dynamically
  const svgWidth = 800;
  const svgHeight = 200;
  const paddingX = 60;
  const paddingY = 30;

  const getChartPoints = () => {
    if (chronologicalSessions.length === 0) return [];
    
    return chronologicalSessions.map((sess, idx) => {
      // Calculate X coordinate: distribute evenly across width
      const x = chronologicalSessions.length > 1
        ? paddingX + (idx / (chronologicalSessions.length - 1)) * (svgWidth - 2 * paddingX)
        : svgWidth / 2;
      
      // Calculate Y coordinate: Map score (0 to 10) to SVG height (height-padding down to padding)
      // Score 10 -> Y = paddingY
      // Score 0 -> Y = svgHeight - paddingY
      const score = sess.overallScore;
      const y = svgHeight - paddingY - (score / 10) * (svgHeight - 2 * paddingY);
      
      return { x, y, score, label: new Date(sess.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), id: sess.id };
    });
  };

  const points = getChartPoints();
  
  // Construct SVG Path strings
  const getLinePath = () => {
    if (points.length === 0) return '';
    if (points.length === 1) return '';
    return points.reduce((path, p, idx) => {
      return idx === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`;
    }, '');
  };

  const getAreaPath = () => {
    if (points.length === 0) return '';
    if (points.length === 1) return '';
    const linePath = getLinePath();
    // Close the area at the bottom-right and bottom-left bounds
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    return `${linePath} L ${lastPoint.x} ${svgHeight - paddingY} L ${firstPoint.x} ${svgHeight - paddingY} Z`;
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div style={{ textAlign: 'center', padding: '5rem' }}>
          <h2>Loading Session Comparison Dashboard...</h2>
          <div className="shimmer" style={{ height: '4px', width: '200px', background: 'var(--border-color)', margin: '1.5rem auto', overflow: 'hidden', position: 'relative' }}>
            <div style={{ height: '100%', width: '50%', background: 'hsl(var(--primary-color))', position: 'absolute', animation: 'shimmer 1.5s infinite linear' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Link href="/dashboard" className="backLink" style={{ alignSelf: 'flex-start', fontSize: '0.9rem', color: 'hsl(var(--foreground-muted))', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <span>←</span> Back to Dashboard
      </Link>

      <div className={styles.titleSection}>
        <h1 className={styles.title}>Stance & Progress Comparison</h1>
        <p className={styles.subtitle}>
          Compare mechanics side-by-side and visualize your performance progression
        </p>
      </div>

      {isDemoMode && (
        <div className="glass-panel" style={{ padding: '0.75rem 1.5rem', borderColor: 'rgba(var(--secondary-rgb), 0.3)', background: 'rgba(var(--secondary-rgb), 0.05)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', color: 'hsl(var(--secondary-color))', fontWeight: 600 }}>
          💡 Offline Mode: Visualizing local simulated session history progress.
        </div>
      )}

      {/* Selectors Bar */}
      <section className={`${styles.selectorBar} glass-panel`}>
        <div className={styles.selectorGroup}>
          <span className={styles.selectLabel}>Baseline Session (A)</span>
          <select 
            className={styles.select} 
            value={sessionAId} 
            onChange={(e) => setSessionAId(e.target.value)}
          >
            {sessions.map(s => (
              <option key={s.id} value={s.id}>
                {new Date(s.createdAt).toLocaleDateString()} - Score: {s.overallScore.toFixed(1)} ({s.id})
              </option>
            ))}
          </select>
        </div>

        <span className={styles.vsBadge}>VS</span>

        <div className={styles.selectorGroup}>
          <span className={styles.selectLabel}>Compare Session (B)</span>
          <select 
            className={styles.select} 
            value={sessionBId} 
            onChange={(e) => setSessionBId(e.target.value)}
          >
            {sessions.map(s => (
              <option key={s.id} value={s.id}>
                {new Date(s.createdAt).toLocaleDateString()} - Score: {s.overallScore.toFixed(1)} ({s.id})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Side by Side details */}
      {sessionA && sessionB && (
        <>
          {/* Delta Metrics Summary */}
          <section className={styles.analysisRow}>
            <div className={`${styles.analysisBlock} glass-panel ${isImprovement ? styles.deltaImprovement : styles.deltaRegression}`}>
              <span className={styles.deltaLabel}>Technique Score Variance</span>
              <span className={`${styles.deltaValue} ${isImprovement ? styles.valueImprovement : styles.valueRegression}`}>
                {isImprovement ? '+' : ''}{scoreDelta.toFixed(2)}
              </span>
              <p className={styles.deltaDesc}>
                {isImprovement 
                  ? 'Great progress! Your technical alignment score has improved since the baseline scan.' 
                  : 'Slight score dip. Check the priority corrections to align posture mechanics during practice.'}
              </p>
            </div>
            
            <div className={`${styles.analysisBlock} glass-panel`}>
              <span className={styles.deltaLabel}>Baseline Priority Fix</span>
              <p className={styles.deltaDesc} style={{ color: 'hsl(var(--foreground-color))', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.25rem' }}>
                "{sessionA.priorityFix}"
              </p>
              <span className={styles.deltaLabel} style={{ marginTop: '0.5rem', display: 'block' }}>Compare Session Fix</span>
              <p className={styles.deltaDesc} style={{ color: 'hsl(var(--foreground-muted))', fontSize: '0.9rem' }}>
                "{sessionB.priorityFix}"
              </p>
            </div>
          </section>

          {/* Side by Side columns */}
          <section className={styles.comparisonGrid}>
            {/* Session A */}
            <div className={`${styles.compareCard} glass-panel`}>
              <div className={styles.compareHeader}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span className={styles.sessionTitle}>Session A (Baseline)</span>
                  <span className={styles.sessionDate}>{new Date(sessionA.createdAt).toLocaleString()}</span>
                </div>
                <div className={getScoreCircleClass(sessionA.overallScore)}>
                  {sessionA.overallScore.toFixed(1)}
                </div>
              </div>

              <div className={styles.detailBlock}>
                <span className={styles.blockLabel}>Priority Fix Target</span>
                <p className={styles.blockText}>{sessionA.priorityFix}</p>
              </div>

              <div className={styles.detailBlock}>
                <span className={styles.blockLabel}>Drill Prescribed</span>
                <p className={styles.blockText} style={{ color: 'hsl(var(--foreground-muted))' }}>{sessionA.drillSuggestion}</p>
              </div>

              <Link href={`/session/${sessionA.id}`} className={styles.viewReportLink} style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
                View Full Baseline Report ➜
              </Link>
            </div>

            {/* Session B */}
            <div className={`${styles.compareCard} glass-panel ${styles.cardActive}`}>
              <div className={styles.compareHeader}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span className={styles.sessionTitle}>Session B (Comparison)</span>
                  <span className={styles.sessionDate}>{new Date(sessionB.createdAt).toLocaleString()}</span>
                </div>
                <div className={getScoreCircleClass(sessionB.overallScore)}>
                  {sessionB.overallScore.toFixed(1)}
                </div>
              </div>

              <div className={styles.detailBlock}>
                <span className={styles.blockLabel}>Current Priority Fix</span>
                <p className={styles.blockText}>{sessionB.priorityFix}</p>
              </div>

              <div className={styles.detailBlock}>
                <span className={styles.blockLabel}>New Drill Prescribed</span>
                <p className={styles.blockText} style={{ color: 'hsl(var(--foreground-muted))' }}>{sessionB.drillSuggestion}</p>
              </div>

              <Link href={`/session/${sessionB.id}`} className={styles.viewReportLink} style={{ alignSelf: 'flex-start', marginTop: 'auto' }}>
                View Full Comparison Report ➜
              </Link>
            </div>
          </section>
        </>
      )}

      {/* Progress Over Time SVG Chart */}
      <section className={`${styles.chartCard} glass-panel`}>
        <div className={styles.chartHeader}>
          <h2 className={styles.chartTitle}>Stance Score Progress Chart</h2>
          <span style={{ fontSize: '0.85rem', color: 'hsl(var(--foreground-muted))' }}>
            Score Progression Over Time
          </span>
        </div>

        <div className={styles.chartContainer}>
          {chronologicalSessions.length === 0 ? (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
              <span>Not enough sessions to plot progression.</span>
            </div>
          ) : (
            <svg className={styles.chartSvg} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
              <defs>
                {/* Line Gradient */}
                <linearGradient id="chartGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="hsl(var(--primary-color))" />
                  <stop offset="100%" stopColor="hsl(var(--secondary-color))" />
                </linearGradient>
                {/* Area under the line gradient */}
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(var(--secondary-rgb), 0.15)" />
                  <stop offset="100%" stopColor="rgba(var(--secondary-rgb), 0)" />
                </linearGradient>
              </defs>

              {/* Y Axis gridlines and markers */}
              {[0, 2.5, 5, 7.5, 10].map((gridVal) => {
                const yPos = svgHeight - paddingY - (gridVal / 10) * (svgHeight - 2 * paddingY);
                return (
                  <g key={gridVal}>
                    <line 
                      x1={paddingX} 
                      y1={yPos} 
                      x2={svgWidth - paddingX} 
                      y2={yPos} 
                      className={styles.gridLine} 
                    />
                    <text 
                      x={paddingX - 15} 
                      y={yPos + 4} 
                      className={styles.chartLabel} 
                      textAnchor="end"
                    >
                      {gridVal.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Shaded Area Below Line */}
              {points.length >= 2 && (
                <path d={getAreaPath()} className={styles.chartArea} />
              )}

              {/* Line Connectors */}
              {points.length >= 2 && (
                <path d={getLinePath()} className={styles.chartLine} />
              )}

              {/* Interactive Points and Labels */}
              {points.map((p, idx) => (
                <g key={idx}>
                  {/* Score Label above point */}
                  <text 
                    x={p.x} 
                    y={p.y - 12} 
                    className={styles.chartValueLabel} 
                    textAnchor="middle"
                  >
                    {p.score.toFixed(1)}
                  </text>
                  
                  {/* Point circle */}
                  <circle 
                    cx={p.x} 
                    cy={p.y} 
                    r={6} 
                    className={styles.chartPoint} 
                    onClick={() => router.push(`/session/${p.id}`)}
                  />
                  
                  {/* Date label at X Axis */}
                  <text 
                    x={p.x} 
                    y={svgHeight - paddingY + 18} 
                    className={styles.chartLabel} 
                    textAnchor="middle"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
      </section>
    </div>
  );
}
