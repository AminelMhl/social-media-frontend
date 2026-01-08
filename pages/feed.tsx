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
      <div key={c.id} className={`comment ${isReply ? 'comment-reply' : ''}`}>
        <div className="comment-header">
          {c.author?.profileImageUrl && (
            <img
              src={c.author.profileImageUrl}
              alt={c.author.displayName}
              className="profile-avatar"
              style={{ width: 20, height: 20 }}
            />
          )}
          <span className="comment-author">
            <a href={`/users/${c.author?.id || ''}`}>
              {c.author?.displayName || 'Anon'}
            </a>
          </span>
          <span>•</span>
          <span>2m</span>
        </div>
        <div className="comment-content">{c.content}</div>
        <div className="comment-actions">
          <button
            type="button"
            className={`vote-btn btn-small ${c.currentUserReaction === 'like' ? 'upvoted' : ''}`}
            onClick={() =>
              handleCommentReaction(
                c.id,
                postId,
                c.currentUserReaction === 'like' ? 'clear' : 'like',
              )
            }
          >
            ▲ {c.likes ?? 0}
          </button>
          <button
            type="button"
            className={`vote-btn btn-small ${c.currentUserReaction === 'dislike' ? 'downvoted' : ''}`}
            onClick={() =>
              handleCommentReaction(
                c.id,
                postId,
                c.currentUserReaction === 'dislike' ? 'clear' : 'dislike',
              )
            }
          >
            ▼ {c.dislikes ?? 0}
          </button>
          {!isReply && (
            <button
              className="action-btn"
              onClick={() => {
                const replyField = document.getElementById(`reply-${c.id}`) as HTMLInputElement;
                if (replyField) replyField.focus();
              }}
            >
              Reply
            </button>
          )}
        </div>
        {!isReply && (
          <form onSubmit={(e) => handleReply(e, postId, c.id)} style={{ marginTop: '8px' }}>
            <div className="flex gap-2">
              <input
                id={`reply-${c.id}`}
                type="text"
                className="form-input"
                placeholder="Write a reply..."
                value={newComment[c.id] || ''}
                onChange={(e) =>
                  setNewComment((prev) => ({
                    ...prev,
                    [c.id]: e.target.value,
                  }))
                }
              />
              <button type="submit" className="btn btn-primary btn-small">
                Reply
              </button>
            </div>
          </form>
        )}
        <div style={{ marginLeft: isReply ? '0' : '20px' }}>
          {(byParent[c.id] || []).map((child) => renderComment(child, true))}
        </div>
      </div>
    );

    return roots.map((c) => renderComment(c, false));
  }

  function handleLogout() {
    localStorage.removeItem('token');
    router.push('/login');
  }

  return (
    <div className="main-content">
      {/* Navigation Header */}
      <nav className="navbar">
        <div className="navbar-content">
          <div className="logo">SocialApp</div>
          <div className="nav-links">
            <a href="/feed" className="nav-link active">Feed</a>
            <a href="/profile" className="nav-link">Profile</a>
            <button 
              className="btn btn-secondary btn-small"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        {/* Create Post Section */}
        <section className="create-post-card">
          <h2 className="create-post-title">Create Post</h2>
          <form onSubmit={handleCreatePost}>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Post title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <textarea
                className="form-textarea"
                placeholder="What's on your mind?"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">Create Post</button>
          </form>
        </section>

        {error && (
          <div className="alert alert-error">{error}</div>
        )}

        {/* Posts Feed */}
        <section>
          {posts.map((post) => (
            <article key={post.id} className="post">
              {/* Vote Section */}
              <div className="post-votes">
                <button
                  type="button"
                  className={`vote-btn ${post.currentUserReaction === 'like' ? 'upvoted' : ''}`}
                  onClick={() =>
                    handlePostReaction(
                      post.id,
                      post.currentUserReaction === 'like' ? 'clear' : 'like',
                    )
                  }
                >
                  ▲
                </button>
                <div className="vote-score">{(post.likes ?? 0) - (post.dislikes ?? 0)}</div>
                <button
                  type="button"
                  className={`vote-btn ${post.currentUserReaction === 'dislike' ? 'downvoted' : ''}`}
                  onClick={() =>
                    handlePostReaction(
                      post.id,
                      post.currentUserReaction === 'dislike' ? 'clear' : 'dislike',
                    )
                  }
                >
                  ▼
                </button>
              </div>

              {/* Post Content */}
              <div className="post-content">
                <div className="post-header">
                  {post.author?.profileImageUrl && (
                    <img
                      src={post.author.profileImageUrl}
                      alt={post.author.displayName}
                      className="profile-avatar"
                      style={{ width: 20, height: 20 }}
                    />
                  )}
                  <span className="post-author">
                    <a href={`/users/${post.author?.id || ''}`}>
                      {post.author?.displayName || 'Unknown'}
                    </a>
                  </span>
                  <span>•</span>
                  <span>2h ago</span>
                </div>
                
                <h3 className="post-title">{post.title}</h3>
                <div className="post-body">{post.content}</div>
                
                <div className="post-actions">
                  <button className="action-btn">
                    💬 {(comments[post.id] || []).length} comments
                  </button>
                  <button className="action-btn">📤 Share</button>
                  <button className="action-btn">🔖 Save</button>
                </div>

                {/* Comments Section */}
                <div className="comments-section">
                  <form onSubmit={(e) => handleCreateComment(e, post.id)}>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Add a comment..."
                        value={newComment[post.id] || ''}
                        onChange={(e) =>
                          setNewComment((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                      />
                      <button type="submit" className="btn btn-primary btn-small">
                        Comment
                      </button>
                    </div>
                  </form>
                  
                  {renderCommentsForPost(post.id)}
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
