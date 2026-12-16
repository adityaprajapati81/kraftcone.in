// The platforms a video was posted on, each with its link (if there is one).
// Used by the Social Media page and the Dashboard.
//
// Example:  <PostLinks posts={job.socialPosts} />
function PostLinks({ posts }) {
  if (!posts || posts.length === 0) return <span className="text-gray-400">-</span>;
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.platform}>
          {post.link ? (
            <a href={post.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
              {post.platform} ↗
            </a>
          ) : (
            <span>{post.platform}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default PostLinks;
