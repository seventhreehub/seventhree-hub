import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import App from '../../App';
import { getSharedContent } from '../../shareLinks';

export default function HomeRoute() {
  const { shareKind, shareId, shareRequest } = useLocalSearchParams();
  const sharedContent = useMemo(() => {
    const target = getSharedContent(shareKind, shareId);
    return target ? { ...target, key: `${target.kind}/${target.id}/${shareRequest || ''}` } : null;
  }, [shareKind, shareId, shareRequest]);

  return <App sharedContent={sharedContent} />;
}
