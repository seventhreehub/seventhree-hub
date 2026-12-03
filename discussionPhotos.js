export const CLUB_DISCUSSION_PHOTO_BUCKET = 'club-discussion-photos';

const privateReference = /^club-discussion-photos\/([0-9a-f-]{36}\/[0-9a-f-]{36}\.[0-9a-z_]+\.(?:jpg|jpeg|png|webp|heic))$/;

export function createClubPhotoObjectName(userId, clubId, extension) {
  const nonce = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${userId}/${clubId}.${Date.now()}_${nonce}.${extension}`;
}

export async function resolveDiscussionPhotos(posts, clubId, storage) {
  if (!clubId) return posts;

  const paths = posts.map((post) => {
    const path = privateReference.exec(post.image_url || '')?.[1];
    return path && path.split('/')[1].split('.')[0] === clubId ? path : null;
  });
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  const signedUrls = new Map();
  if (uniquePaths.length) {
    try {
      const { data } = await storage.from(CLUB_DISCUSSION_PHOTO_BUCKET).createSignedUrls(uniquePaths, 300);
      for (const photo of data || []) {
        if (!photo.error && photo.signedUrl) signedUrls.set(photo.path, photo.signedUrl);
      }
    } catch (_error) {
      // A failed signing request leaves the post text visible.
    }
  }

  return posts.map((post, index) => ({
    ...post,
    image_url: signedUrls.get(paths[index]) || null,
  }));
}
