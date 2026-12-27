import TouchableOpacity from '../Action';
import React from 'react';
import { Alert, Linking, Platform, Text,  View } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as Clipboard from 'expo-clipboard';
import { SUPPORT_EMAIL, useTheme } from '../../theme';
import { diagnostics, supportDraft } from './diagnostics.mjs';

function details() {
  return diagnostics({
    go: Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo',
    configured: Constants.expoConfig?.version,
    version: Application.nativeApplicationVersion, build: Application.nativeBuildVersion,
    platform: Platform.OS, model: Device.modelName, os: Device.osVersion,
  });
}
export async function contactSupport(message='') {
  try {
    await Linking.openURL(supportDraft(SUPPORT_EMAIL, details(), message));
  } catch {
    Alert.alert('Email support', 'Copy the diagnostics and email '+SUPPORT_EMAIL+' from your preferred mail app.');
  }
}
async function copy() {
  try {
    if (!await Clipboard.setStringAsync(details())) throw new Error();
    Alert.alert('Diagnostics copied');
  } catch { Alert.alert('Select the technical information to copy it manually.'); }
}
export default function Support() {
  const {styles}=useTheme();
  const [expanded,setExpanded]=React.useState(false);
  const info=details().split('\n');
  return <View style={styles.card}>
    <Text style={styles.cardTag}>ABOUT SEVENTHREE HUB</Text>
    <Text style={styles.cardSub}>{info.slice(0,info[1]?.includes('Expo Go') ? 2 : 3).join(' · ')}</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} style={styles.backBtn} onPress={()=>setExpanded(!expanded)}>
      <Text style={styles.backBtnText}>{expanded?'Hide diagnostics':'View or copy diagnostics'}</Text>
    </TouchableOpacity>
    {expanded && <>
      <Text selectable style={styles.postBody}>{info.join('\n')}</Text>
      <TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={copy}>
        <Text style={styles.manageClubBtnText}>Copy diagnostics</Text>
      </TouchableOpacity>
    </>}
    <TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={()=>contactSupport()}>
      <Text style={styles.manageClubBtnText}>Email technical support</Text>
    </TouchableOpacity>
    <Text style={styles.cardSub}>Review or remove the technical details in your email before sending.</Text>
  </View>;
}
