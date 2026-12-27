module.exports = ({ config }) => {
  if (process.env.SEVENTHREE_REVIEW_APK === '1') {
    if (process.env.EXPO_PUBLIC_PHASE3_TEST !== '1' ||
        process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL !== 'https://djinsuxoqmbuxorfiqzd.supabase.co' ||
        process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.GOOGLE_SERVICES_JSON) {
      throw new Error('Review APK requires an isolated Android smoke environment');
    }
    return {...config, name:'SevenThree Test',scheme:'seventhreereview',
      updates:{enabled:false},android:{...config.android,package:'com.seventhreehub.review'}};
  }
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();
  if (!googleServicesFile) return config;

  return {
    ...config,
    android: { ...config.android, googleServicesFile },
  };
};
