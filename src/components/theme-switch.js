import React, { useEffect, useState } from 'react';
import { FaMoon, FaSun } from 'react-icons/fa';

const STORAGE_KEY = 'theme';
const darkQuery = '(prefers-color-scheme: dark)';

const applyTheme = (theme) => document.documentElement.setAttribute('data-theme', theme);

const ThemeSwitch = () => {
  const [ theme, setTheme ] = useState(null);

  useEffect(() => {
    setTheme(document.documentElement.getAttribute('data-theme') || 'light');

    // follow system changes until the user picks a theme explicitly
    const mq = window.matchMedia(darkQuery);
    const onChange = (e) => {
      if (localStorage.getItem(STORAGE_KEY)) return;
      const next = e.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable; theme still applies for this visit
    }
  };

  const isDark = theme === 'dark';
  const label = isDark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему';

  return (
    <div className="navbar-end">
      <div className="navbar-item">
        <button
          type="button"
          className="button is-primary is-inverted is-outlined is-small"
          onClick={toggle}
          aria-label={label}
          title={label}
          disabled={theme === null}
        >
          <span className="icon">{isDark ? <FaSun /> : <FaMoon />}</span>
        </button>
      </div>
    </div>
  );
};

export default ThemeSwitch;
