import { playerDocument } from '../../docs/featured-model.mjs';

export default function Player({ post }) {
  return (
    <iframe title={post.format === 'youtube' ? 'YouTube video player' : 'Instagram player'}
      srcDoc={playerDocument(post)}
      sandbox={post.format === 'instagram' ? 'allow-scripts allow-presentation' : 'allow-scripts allow-same-origin allow-presentation'}
      allow="encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      style={{ border: 0, width:'100%', height:'100%' }}
    />
  );
}
