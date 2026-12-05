import { useEffect, useState } from 'react';
import styles from './WorkspaceDemo.module.css';

const API_BASE = 'http://localhost:5000';
const ROLES = ['Guest', 'Player', 'Creator', 'Administrator'];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ search: query.trim(), status });
      try {
        const response = await fetch(`${API_BASE}/api/users?${params}`, {
          credentials: 'include',
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(response.status === 401 || response.status === 403
            ? 'Sign in with an Administrator account to manage users.'
            : data.message || 'Unable to load users.');
        }
        setUsers(data.users);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setUsers([]);
        setError(requestError.message || 'Unable to reach the server.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query ? 250 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, status, refresh]);

  const updateUser = async (user, action, value) => {
    setBusyId(user._id);
    setError('');
    try {
      const response = await fetch(
        `${API_BASE}/api/users/${encodeURIComponent(user._id)}/${action}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(value),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(response.status === 401 || response.status === 403
          ? 'Administrator access is required to make this change.'
          : data.message || 'Unable to update user.');
      }
      setRefresh((previous) => previous + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the server.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <input
          aria-label="Search users"
          placeholder="Search username or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Filter users by status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          {['All', 'Active', 'Suspended'].map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>

      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading users...</p>
      ) : users.length === 0 ? (
        !error && <p>No users match your search.</p>
      ) : (
        <div className={styles.tableScroll}>
          <table>
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      aria-label={`Role for ${user.username}`}
                      value={user.role}
                      disabled={busyId !== null}
                      onChange={(event) => updateUser(user, 'role', { role: event.target.value })}
                    >
                      {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </td>
                  <td>{user.active ? 'Active' : 'Suspended'}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => updateUser(user, 'status', { active: !user.active })}
                    >
                      {busyId === user._id ? 'Saving...' : user.active ? 'Suspend' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
