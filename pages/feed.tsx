import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/router';

const POST_SERVICE_URL =
  process.env.NEXT_PUBLIC_POST_SERVICE_URL || 'http://localhost:3002';
const COMMENT_SERVICE_URL =
  process.env.NEXT_PUBLIC_COMMENT_SERVICE_URL || 'http://localhost:3003';

interface Author {
  id: string;
  displayName: string;
  profileImageUrl?: string;
}

interface Post {
  id: string;
  userId: string;
  title: string;
  content: string;
  author?: Author;
  likes?: number;
  dislikes?: number;
  currentUserReaction?: 'like' | 'dislike' | null;
}

interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  author?: Author;
  parentCommentId?: string | null;
  likes?: number;
  dislikes?: number;
  currentUserReaction?: 'like' | 'dislike' | null;
}

export default function FeedPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    loadPosts();
  }, [router]);

  async function loadPosts() {
    try {
      const res = await fetch(`${POST_SERVICE_URL}/posts`);
      if (!res.ok) {
        throw new Error('Failed to load posts');
      }
      const data = await res.json();
      setPosts(data);
      data.forEach((p: Post) => loadComments(p.id));
    } catch (err: any) {
      setError(err.message || 'Failed to load posts');
    }
  }

  async function loadComments(postId: string) {
    try {
      const res = await fetch(
        `${COMMENT_SERVICE_URL}/comments/post/${postId}`,
      );
      if (!res.ok) {
        throw new Error('Failed to load comments');
      }
      const data = await res.json();
      setComments((prev) => ({ ...prev, [postId]: data }));
    } catch (err) {
      // ignore per-post errors
    }
  }

  async function handleCreatePost(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const res = await fetch(`${POST_SERVICE_URL}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: newTitle, content: newContent }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to create post');
      }
      setNewTitle('');
      setNewContent('');
      await loadPosts();
    } catch (err: any) {
      setError(err.message || 'Failed to create post');
    }
  }

  async function handleCreateComment(e: FormEvent, postId: string) {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const res = await fetch(`${COMMENT_SERVICE_URL}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          postId,
          content: newComment[postId] || '',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to add comment');
      }
      setNewComment((prev) => ({ ...prev, [postId]: '' }));
      await loadComments(postId);
    } catch (err: any) {
      setError(err.message || 'Failed to add comment');
    }
  }

  async function handlePostReaction(
    postId: string,
    reaction: 'like' | 'dislike' | 'clear',
  ) {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    const path =
      reaction === 'clear'
        ? `${POST_SERVICE_URL}/posts/${postId}/reaction`
        : `${POST_SERVICE_URL}/posts/${postId}/${reaction}`;
    const method = reaction === 'clear' ? 'DELETE' : 'POST';
    await fetch(path, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadPosts();
  }

  async function handleCommentReaction(
    commentId: string,
    postId: string,
    reaction: 'like' | 'dislike' | 'clear',
  ) {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    const path =
      reaction === 'clear'
        ? `${COMMENT_SERVICE_URL}/comments/${commentId}/reaction`
        : `${COMMENT_SERVICE_URL}/comments/${commentId}/${reaction}`;
    const method = reaction === 'clear' ? 'DELETE' : 'POST';
    await fetch(path, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadComments(postId);
  }

  async function handleReply(
    e: FormEvent,
    postId: string,
    parentCommentId: string,
  ) {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      const res = await fetch(`${COMMENT_SERVICE_URL}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          postId,
          content: newComment[parentCommentId] || '',
          parentCommentId,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to add reply');
      }
      setNewComment((prev) => ({ ...prev, [parentCommentId]: '' }));
      await loadComments(postId);
    } catch (err: any) {
      setError(err.message || 'Failed to add reply');
    }
  }

  function renderCommentsForPost(postId: string) {
    const all = comments[postId] || [];
    const roots = all.filter((c) => !c.parentCommentId);
    const byParent: Record<string, Comment[]> = {};
    all.forEach((c) => {
      if (c.parentCommentId) {
        if (!byParent[c.parentCommentId]) {
          byParent[c.parentCommentId] = [];
        }
        byParent[c.parentCommentId].push(c);
      }
    });

    const renderComment = (c: Comment, isReply: boolean) => (
      <div
        key={c.id}
        style={{
          marginBottom: '0.5rem',
          marginLeft: isReply ? '1.5rem' : 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {c.author?.profileImageUrl && (
            <img
              src={c.author.profileImageUrl}
              alt={c.author.displayName}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                objectFit: 'cover',
                marginRight: '0.5rem',
              }}
            />
          )}
          <strong>
            <a href={`/users/${c.author?.id || ''}`}>
              {c.author?.displayName || 'Anon'}
            </a>
          </strong>
        </div>
        <div>{c.content}</div>
        <div style={{ fontSize: '0.8rem', color: '#555' }}>
          <button
            type="button"
            onClick={() =>
              handleCommentReaction(
                c.id,
                postId,
                c.currentUserReaction === 'like' ? 'clear' : 'like',
              )
            }
          >
            👍 {c.likes ?? 0}
          </button>
          <button
            type="button"
            onClick={() =>
              handleCommentReaction(
                c.id,
                postId,
                c.currentUserReaction === 'dislike' ? 'clear' : 'dislike',
              )
            }
            style={{ marginLeft: '0.5rem' }}
          >
            👎 {c.dislikes ?? 0}
          </button>
          {!isReply && (
            <form
              onSubmit={(e) => handleReply(e, postId, c.id)}
              style={{ display: 'inline', marginLeft: '0.5rem' }}
            >
              <input
                type="text"
                placeholder="Reply"
                value={newComment[c.id] || ''}
                onChange={(e) =>
                  setNewComment((prev) => ({
                    ...prev,
                    [c.id]: e.target.value,
                  }))
                }
                style={{ width: 150 }}
              />
              <button type="submit" style={{ marginLeft: '0.25rem' }}>
                Reply
              </button>
            </form>
          )}
        </div>
        {(byParent[c.id] || []).map((child) => renderComment(child, true))}
      </div>
    );

    return roots.map((c) => renderComment(c, false));
  }

  function handleLogout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  return (
    <div style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h1>Feed</h1>
        <div>
          <a href="/profile" style={{ marginRight: '1rem' }}>
            Profile
          </a>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <section style={{ margin: '1rem 0', padding: '1rem', border: '1px solid #ccc' }}>
        <h2>Create Post</h2>
        <form onSubmit={handleCreatePost}>
          <div>
            <input
              type="text"
              placeholder="Title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <textarea
              placeholder="What's on your mind?"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              required
            />
          </div>
          <button type="submit">Post</button>
        </form>
      </section>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <section>
        {posts.map((post) => (
          <article
            key={post.id}
            style={{
              border: '1px solid #ccc',
              padding: '1rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {post.author?.profileImageUrl && (
                <img
                  src={post.author.profileImageUrl}
                  alt={post.author.displayName}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    marginRight: '0.5rem',
                  }}
                />
              )}
              <div>
                <h3 style={{ margin: 0 }}>{post.title}</h3>
                <p style={{ fontSize: '0.9rem', color: '#555', margin: 0 }}>
                  By{' '}
                  <a href={`/users/${post.author?.id || ''}`}>
                    {post.author?.displayName || 'Unknown'}
                  </a>
                </p>
              </div>
            </div>
            <p>{post.content}</p>
            <div style={{ marginBottom: '0.5rem' }}>
              <button
                type="button"
                onClick={() =>
                  handlePostReaction(
                    post.id,
                    post.currentUserReaction === 'like' ? 'clear' : 'like',
                  )
                }
              >
                👍 {post.likes ?? 0}
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePostReaction(
                    post.id,
                    post.currentUserReaction === 'dislike' ? 'clear' : 'dislike',
                  )
                }
                style={{ marginLeft: '0.5rem' }}
              >
                👎 {post.dislikes ?? 0}
              </button>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <h4>Comments</h4>
              {renderCommentsForPost(post.id)}
              <form onSubmit={(e) => handleCreateComment(e, post.id)}>
                <input
                  type="text"
                  placeholder="Add a comment"
                  value={newComment[post.id] || ''}
                  onChange={(e) =>
                    setNewComment((prev) => ({
                      ...prev,
                      [post.id]: e.target.value,
                    }))
                  }
                  required
                />
                <button type="submit" style={{ marginLeft: '0.5rem' }}>
                  Comment
                </button>
              </form>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
