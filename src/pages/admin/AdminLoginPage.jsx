import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { initAdminLogin } from '../../admin/services/adminBridge.js';
import {
  fetchAdminLoginLockStatus,
  formatLockoutClock,
  formatLockoutDuration,
} from '../../utils/adminLoginLockoutClient.js';
import '../../styles/admin-login-luxury.css';
import '../../styles/admin-tabler-icons.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockEndsAt, setLockEndsAt] = useState(0);
  const [lockMessage, setLockMessage] = useState('');
  const [lockClock, setLockClock] = useState('');
  const lockEndsAtRef = useRef(0);

  const applyLockStatus = useCallback((status) => {
    const isLocked = !!status?.locked;
    setLocked(isLocked);

    if (isLocked) {
      const remainingMs = Math.max(0, Number(status?.remainingMs) || 0);
      const endsAt = Date.now() + remainingMs;
      lockEndsAtRef.current = endsAt;
      setLockEndsAt(endsAt);
      setLockMessage(
        status?.remainingLabel || formatLockoutDuration(remainingMs)
      );
      setLockClock(status?.remainingClock || formatLockoutClock(remainingMs));
    } else {
      lockEndsAtRef.current = 0;
      setLockEndsAt(0);
      setLockMessage('');
      setLockClock('');
    }
  }, []);

  useEffect(() => {
    document.body.classList.add('admin-page', 'login-luxury');
    return () => document.body.classList.remove('admin-page', 'login-luxury');
  }, []);

  useEffect(() => {
    if (!document.getElementById('admin-luxury-fonts')) {
      const fonts = document.createElement('link');
      fonts.id = 'admin-luxury-fonts';
      fonts.rel = 'stylesheet';
      fonts.href =
        'https://fonts.googleapis.com/css2?family=Public+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap';
      document.head.appendChild(fonts);
    }
  }, []);

  useEffect(() => {
    if (!document.getElementById('fa-admin')) {
      const link = document.createElement('link');
      link.id = 'fa-admin';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
      document.head.appendChild(link);
    }

    let cancelled = false;

    (async () => {
      if (!cancelled) {
        await initAdminLogin(navigate, {
          onSubmitStart: () => setSubmitting(true),
          onSubmitEnd: () => setSubmitting(false),
          onLockChange: (status) => {
            if (!cancelled) applyLockStatus(status);
          },
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, applyLockStatus]);

  useEffect(() => {
    let cancelled = false;

    const sync = async () => {
      const status = await fetchAdminLoginLockStatus();
      if (!cancelled) applyLockStatus(status);
    };

    sync();
    const poll = window.setInterval(sync, 10000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [applyLockStatus]);

  useEffect(() => {
    if (!locked || lockEndsAt <= Date.now()) return undefined;

    const tick = () => {
      const endsAt = lockEndsAtRef.current;
      if (!endsAt) return;

      const left = Math.max(0, endsAt - Date.now());
      if (left <= 0) {
        setLocked(false);
        setLockMessage('');
        setLockClock('');
        setLockEndsAt(0);
        lockEndsAtRef.current = 0;
        fetchAdminLoginLockStatus().then(applyLockStatus);
        return;
      }

      setLockMessage(formatLockoutDuration(left));
      setLockClock(formatLockoutClock(left));
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);

    return () => window.clearInterval(intervalId);
  }, [locked, lockEndsAt, applyLockStatus]);

  const formLocked = locked || submitting;

  return (
    <div className="login-luxury">
      <div className="login-luxury__inner">
        <a
          className="login-luxury__website-link"
          href="/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <i className="ti ti-world" aria-hidden="true" /> View website
        </a>

        <div className="login-luxury__card">
          <div className="login-luxury__brand">
            <span className="login-luxury__brand-logo">
              <img src="/img/admin-login-logo.png" alt="" />
            </span>
          </div>

          <h1 className="login-luxury__title">HỆ THỐNG QUẢN TRỊ</h1>
          <p className="login-luxury__subtitle">
            Vui lòng đăng nhập vào tài khoản của bạn !
          </p>

          {locked && (
            <div className="login-luxury__lock-banner" role="alert" aria-live="polite">
              <i className="ti ti-shield" aria-hidden="true" />
              <div className="login-luxury__lock-copy">
                <strong>Đăng nhập tạm khóa</strong>
                <div className="login-luxury__lock-timer">
                  <span className="login-luxury__lock-timer-label">Thời gian còn lại</span>
                  <span className="login-luxury__lock-timer-value">{lockClock || '05:00'}</span>
                  <span className="login-luxury__lock-timer-hint">{lockMessage}</span>
                </div>
              </div>
            </div>
          )}

          <form id="login-form" className="login-luxury__form">
            <div className="login-luxury__field">
              <label htmlFor="username">Tài khoản</label>
              <div className="login-luxury__input-wrap">
                <input
                  type="text"
                  id="username"
                  name="username"
                  required
                  autoComplete="username"
                  placeholder="Tài khoản"
                  disabled={formLocked}
                />
                <i className="ti ti-mail" aria-hidden="true" />
              </div>
            </div>

            <div className="login-luxury__field">
              <label htmlFor="password">Mật khẩu</label>
              <div className="login-luxury__input-wrap login-luxury__input-wrap--group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  required
                  autoComplete="current-password"
                  placeholder="············"
                  disabled={formLocked}
                />
                <button
                  type="button"
                  className="login-luxury__toggle-pw"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={formLocked}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  <i className={`ti ${showPassword ? 'ti-eye-off' : 'ti-eye'}`} />
                </button>
              </div>
            </div>

            <label className="login-luxury__remember" htmlFor="login-remember-me">
              <input type="checkbox" id="login-remember-me" name="remember" />
              Ghi nhớ đăng nhập
            </label>

            <div id="error-message" className="login-luxury__error" style={{ display: 'none' }} />

            <button type="submit" className="login-luxury__submit" disabled={formLocked}>
              <i className={`ti ${submitting ? 'ti-loader-2' : locked ? 'ti-lock' : 'ti-login'}`} />
              {submitting ? 'Đang xác thực...' : locked ? 'Đăng nhập tạm khóa' : 'Đăng nhập'}
            </button>

            <div className="login-luxury__hotline">
              <p>
                <a href="https://nasani.vn/" target="_blank" rel="noopener noreferrer">
                  <img src="/img/nasani.png" alt="nasani" />
                </a>
                <a href="tel:02837154879">Hotline: 028.3715.4879</a>
              </p>
            </div>
          </form>
        </div>

        <div className="login-luxury__copyright">
          CÔNG TY TNHH CÔNG NGHỆ PHẦN MỀM NASANI
        </div>
      </div>
    </div>
  );
}
