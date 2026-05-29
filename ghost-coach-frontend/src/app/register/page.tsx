/* src/app/register/page.tsx - Player Registration Page */
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setAuthData, getCurrentUser } from '@/services/api';
import styles from '@/styles/auth.module.css';

export default function Register() {
  const router = useRouter();
  
  useEffect(() => {
    if (getCurrentUser()) {
      router.replace('/dashboard');
    }
  }, [router]);

  // Basic Info State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Sports Context State (passed to vision API prompt)
  const [sport, setSport] = useState('Cricket');
  const [position, setPosition] = useState('');
  const [age, setAge] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Beginner');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper options for position/roles based on selected sport
  const getPositionPlaceholder = () => {
    switch (sport) {
      case 'Cricket': return 'e.g. Batsman, Fast Bowler, Wicketkeeper';
      case 'Football': return 'e.g. Goalkeeper, Striker, Midfielder';
      case 'Basketball': return 'e.g. Point Guard, Center, Small Forward';
      case 'Badminton': return 'e.g. Singles, Doubles Player';
      default: return 'e.g. Attacker, Defender';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password || !sport || !position || !age) {
      setError('Please fill in all fields.');
      return;
    }



    setLoading(true);
    setError(null);

    const payload = {
      fullName,
      email,
      password,
      sport,
      position,
      age: parseInt(age, 10),
      experienceLevel,
    };

    try {
      // API call to registration
      const data = await api.post('/api/auth/register', payload);
      
      // Auto login after registration
      if (data.token && data.user) {
        setAuthData(data.token, data.refreshToken, data.user);
        router.push('/dashboard');
      } else {
        // If API doesn't return auto-auth tokens, redirect to login
        router.push('/login');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create account. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={`${styles.card} glass-panel`}>
        <div className={styles.header}>
          <h1 className={styles.title}>Athlete Registration</h1>
          <p className={styles.subtitle}>Configure your profile context for personalized AI coaching</p>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="fullName">
              Full Name
            </label>
            <input
              id="fullName"
              className={styles.input}
              type="text"
              placeholder="Virat Kohli"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              className={styles.input}
              type="email"
              placeholder="virat@playmotech.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className={styles.input}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {/* Sport Selection */}
          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="sport">
              Primary Sport
            </label>
            <select
              id="sport"
              className={styles.select}
              value={sport}
              onChange={(e) => {
                setSport(e.target.value);
                setPosition(''); // Reset position when sport changes
              }}
              disabled={loading}
              required
            >
              <option value="Cricket">Cricket</option>
              <option value="Football">Football</option>
              <option value="Basketball">Basketball</option>
              <option value="Badminton">Badminton</option>
            </select>
          </div>

          {/* Position/Role */}
          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="position">
              Position or Role
            </label>
            <input
              id="position"
              className={styles.input}
              type="text"
              placeholder={getPositionPlaceholder()}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {/* Age & Experience Level */}
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className={styles.inputGroup} style={{ flex: 1 }}>
              <label className={styles.label} htmlFor="age">
                Age
              </label>
              <input
                id="age"
                className={styles.input}
                type="number"
                min="5"
                max="99"
                placeholder="24"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                disabled={loading}
                required
              />
            </div>
            
            <div className={styles.inputGroup} style={{ flex: 2 }}>
              <label className={styles.label} htmlFor="experienceLevel">
                Level
              </label>
              <select
                id="experienceLevel"
                className={styles.select}
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                disabled={loading}
                required
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <button className={styles.submitBtn} type="submit" disabled={loading}>
            {loading ? 'Creating Profile...' : 'Complete Registration'}
          </button>
        </form>

        <p className={styles.footerText}>
          Already registered?
          <Link href="/login" className={styles.link}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
