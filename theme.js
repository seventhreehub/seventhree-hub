import {minimumTouchTarget,mobileContrast} from './src/mobileQuality.mjs';
import React,{createContext,useContext,useState,useEffect,useMemo,useRef} from 'react';
import { StyleSheet, Dimensions, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SCREEN_WIDTH = Dimensions.get('window').width;
export const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.8, 315);
export const SUPPORT_EMAIL = 'seventhreehub@gmail.com';

export const DARK = Object.freeze({
  bg: '#0B0B0E',
  surface: '#1B1B20',
  surfaceElevated: '#25252B',
  border: '#34343B',
  accent: '#FF956B',
  orange: '#FF4500',
  orangeSoft: 'rgba(255, 69, 0, 0.14)',
  white: '#F8FAFC',
  muted: '#B2B2BC',
  green: '#22C55E',
  greenSoft: 'rgba(34, 197, 94, 0.15)',
  red: mobileContrast.dark.dangerText,
  controlBorder: mobileContrast.dark.controlBorder,
  redSoft: 'rgba(239, 68, 68, 0.15)',
  amber: '#F59E0B',
  mode:'dark', onSolid:'#FFFFFF', onPrimary:'#151110', primary:'#FF7846',
  solidOrange:'#B83913', solidRed:'#7F1D1D', solidGreen:'#15803D', solidNeutral:'#333338',
  switchOff:'#55555D', highlight:'#241A18', highlightBorder:'#714532', selected:'#5B392E',
  feature:'#261B18', featureBorder:'#674539', warmBadge:'#46312A', warmBadgeBorder:'#795246',
  coolBadge:'#2D353D', coolBadgeBorder:'#4E5C69', dockBorder:'#727279',
  dockFill:'#303036', dockBase:'rgba(19,19,23,0.42)', dockOverlay:'rgba(19,19,23,0.2)',
  dockSelection:'rgba(116,73,54,0.88)', dockSelectionBorder:'#B07A64',
  skeleton:'#38383F', rank:'#603E30',
});
export const LIGHT=Object.freeze({
  ...DARK, mode:'light', controlBorder:mobileContrast.light.controlBorder, bg:'#F3F3F5', surface:'#FFFFFF', surfaceElevated:'#EBEBEF', border:'#D4D4DB',
  white:'#202026', muted:'#565660', accent:'#A62E0C', orange:'#A9320E', orangeSoft:'#FCE8E0',
  green:'#146B38', greenSoft:'#DFF2E5', red:mobileContrast.light.dangerText, redSoft:'#FDE8E8', amber:'#865500',
  highlight:'#FFF1EB', highlightBorder:'#E5B2A0', selected:'#F8D2C1', feature:'#FFF0E9', featureBorder:'#E2B3A1',
  warmBadge:'#F5DED4', warmBadgeBorder:'#D5A48F', coolBadge:'#E2EAF1', coolBadgeBorder:'#BECBD9',
  dockBorder:'#C7C7CF', dockFill:'#FFFFFF', dockBase:'rgba(255,255,255,0.54)', dockOverlay:'rgba(255,255,255,0.14)',
  dockSelection:'rgba(255,216,198,0.94)', dockSelectionBorder:'#D79D84',
  skeleton:'#DADAE0', rank:'#F5D5C5', switchOff:'#A0A0A8',
});
function makeStyles(BRAND){return StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND.bg },
  authContainer: { padding: 20, justifyContent: 'center', flexGrow: 1, maxWidth: 540, width: '100%', alignSelf:'center' },
  logoBlock: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  logoMain: { color: BRAND.white, fontSize: 38, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  logoSub: { color: BRAND.orange, fontSize: 19, fontWeight: '900', marginLeft: 6, letterSpacing: 2 },
  tagline: { color: BRAND.muted, textAlign: 'center', marginTop: 6, marginBottom: 26, fontSize: 14 },

  card: {
    backgroundColor: BRAND.surface,
    borderRadius: 22,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  cardHighlight: {
    borderColor: BRAND.highlightBorder,
    backgroundColor: BRAND.highlight,
  },

  toggleRow: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: BRAND.bg,
    borderRadius: 22,
    padding: 5,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  toggleBtn: { flex: 1, minWidth: 0, minHeight: minimumTouchTarget, padding: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  toggleBtnActive: { backgroundColor: BRAND.selected },
  toggleText: { color: BRAND.white, fontWeight: '700', fontSize: 13, textAlign:'center' },

  label: { color: BRAND.muted, fontSize: 13, fontWeight: '700', marginBottom: 7, marginTop: 14 },
  input: {
    backgroundColor: BRAND.bg,
    color: BRAND.white,
    borderWidth: 1,
    borderColor: BRAND.controlBorder,
    borderRadius: 15,
    minHeight: minimumTouchTarget,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },

  pickerTriggerBtn: {
    flex: 1,
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  pickerTriggerLabel: { color: BRAND.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  pickerTriggerValue: { color: BRAND.white, fontSize: 14, fontWeight: '800', marginTop: 3 },
  nativePickerBox: {
    backgroundColor: BRAND.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BRAND.border,
    marginTop: 10,
    padding: 8,
    alignItems: 'center',
  },

  chipRow: { flexDirection: 'row', marginBottom: 6 },
  rolePickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: {
    backgroundColor: BRAND.surfaceElevated,
    borderWidth: 1,
    borderColor: BRAND.controlBorder,
    minHeight: minimumTouchTarget,
    justifyContent:'center',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 6,
  },
  chipSelected: { borderColor: BRAND.accent, backgroundColor: BRAND.orangeSoft },
  chipText: { color: BRAND.white, fontSize: 12, fontWeight: '700' },

  primaryBtn: {
    backgroundColor: BRAND.primary,
    paddingVertical: 15,
    borderRadius: 17,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: { color: BRAND.onPrimary, fontWeight: '800', fontSize: 15, letterSpacing: 0.2 },
  guestBtn: { minHeight:minimumTouchTarget, justifyContent:'center',marginTop:18,alignItems:'center',padding:10 },
  guestBtnText: { color: BRAND.muted, fontSize: 14, fontWeight: '600' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: BRAND.bg,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
  },
  menuBtn: {
    backgroundColor: BRAND.surface,
    borderWidth: 1,
    borderColor: BRAND.border,
    width: minimumTouchTarget,
    height: minimumTouchTarget,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnIcon: { color: BRAND.white, fontSize: 18, fontWeight: '800' },
  headerBrand: { flexDirection:'row',alignItems:'baseline',flexShrink:1,flexWrap:'wrap' },
  headerLogo: { color: BRAND.white, fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  headerHub: { color: BRAND.orange, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },

  badgeContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleBadge: { backgroundColor: BRAND.solidOrange, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6 },
  roleBadgeText: { color: BRAND.onSolid, fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  miniBadge: {
    backgroundColor: BRAND.orangeSoft,
    borderWidth: 1,
    borderColor: BRAND.orange,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  miniBadgeText: { color: BRAND.orange, fontSize: 9, fontWeight: '800' },

  content: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },
  sectionTitle: { color: BRAND.white, fontSize: 24, fontWeight: '800', marginBottom: 14, letterSpacing: -0.7, flexShrink: 1 },
  cardTag: { color: BRAND.accent, fontSize: 11, fontWeight: '800', marginBottom: 5, letterSpacing: 0.5 },
  lockedTag: { color: BRAND.muted, fontSize: 10, fontWeight: '800' },
  cardTitle: { color: BRAND.white, fontSize: 18, fontWeight: '700', lineHeight: 24, flexShrink: 1 },
  matchScore: { color: BRAND.white, fontSize: 18, fontWeight: '800', marginVertical: 4 },
  cardSub: { color: BRAND.muted, fontSize: 13, marginTop: 4, lineHeight: 19 },
  lockedText: { color: BRAND.orange, fontSize: 13, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusText: { color: BRAND.green, fontSize: 11, fontWeight: '800' },
  pendingStatusText: { color: BRAND.amber, fontSize: 11, fontWeight: '700', marginTop: 2 },

  secretaryBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: BRAND.border,
  },
  contactLinkText: { color: BRAND.orange, fontSize: 13, fontWeight: '700', marginTop: 4 },

  settingSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: BRAND.border,
    paddingTop: 14,
    marginTop: 14,
  },

  availChoiceBtn: {
    minHeight:minimumTouchTarget,
    justifyContent:'center',
    flex: 1,
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  availGoingActive: { backgroundColor: BRAND.greenSoft, borderColor: BRAND.green },
  availNotGoingActive: { backgroundColor: BRAND.redSoft, borderColor: BRAND.red },

  membershipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: BRAND.bg,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  membershipClub: { color: BRAND.white, fontSize: 14, fontWeight: '700' },
  multiClubWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  backBtn: { minHeight:minimumTouchTarget,justifyContent:'center',marginBottom:8,paddingVertical:4 },
  backBtnText: { color: BRAND.accent, fontSize: 14, fontWeight: '700' },
  smallOrangeBtn: { backgroundColor: BRAND.solidOrange,minHeight:minimumTouchTarget,justifyContent:'center',paddingHorizontal:14,paddingVertical:10,borderRadius:12 },
  smallOrangeBtnText: { color: BRAND.onSolid, fontSize: 12, fontWeight: '800' },

  manageClubBtn: {
    minHeight:minimumTouchTarget,
    justifyContent:'center',
    marginTop: 12,
    backgroundColor: BRAND.orangeSoft,
    borderWidth: 1,
    borderColor: BRAND.orange,
    paddingVertical: 11,
    borderRadius: 15,
    alignItems: 'center',
  },
  manageClubBtnText: { color: BRAND.orange, fontSize: 12, fontWeight: '800' },

  adminMemberBox: {
    backgroundColor: BRAND.bg,
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: BRAND.border,
  },

  photoAttachBtn: {
    minHeight:minimumTouchTarget,
    justifyContent:'center',
    marginTop: 12,
    backgroundColor: BRAND.surfaceElevated,
    borderWidth: 1,
    borderColor: BRAND.border,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  photoAttachText: { color: BRAND.white, fontSize: 13, fontWeight: '700' },
  previewImage: { width: '100%', height: 165, borderRadius: 12, marginTop: 10, resizeMode: 'cover' },
  thumbPreview: { width: 85, height: 85, borderRadius: 10, resizeMode: 'cover' },
  removeThumbBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.8)',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },

  marketplaceCardImage: { width: SCREEN_WIDTH - 66, height: 195, borderRadius: 12, resizeMode: 'cover' },
  marketplaceDetailImage: { width: SCREEN_WIDTH - 66, height: 250, borderRadius: 12, resizeMode: 'cover' },
  priceBadge: { backgroundColor: BRAND.solidOrange, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 8 },
  priceBadgeText: { color: BRAND.onSolid, fontSize: 15, fontWeight: '900' },
  soldBadge: {
    backgroundColor: BRAND.redSoft,
    borderWidth: 1,
    borderColor: BRAND.red,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  soldBadgeText: { color: BRAND.red, fontSize: 11, fontWeight: '900' },

  postAuthor: { color: BRAND.white, fontSize: 14, fontWeight: '800' },
  postBody: { color: BRAND.white, fontSize: 15, lineHeight: 22 },
  postImage: { width: '100%', height: 210, borderRadius: 12, marginTop: 10, resizeMode: 'cover' },

  modalRoot: { flex: 1, flexDirection: 'row' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.72)' },
  drawerContainer: {
    backgroundColor: BRAND.surface,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: BRAND.border,
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
  },
  closeDrawerBtn: { minHeight:minimumTouchTarget,minWidth:minimumTouchTarget,alignItems:'center',justifyContent:'center' },
  closeDrawerText: { color: BRAND.muted, fontSize: 18, fontWeight: '800' },
  drawerUserBox: {
    padding: 16,
    backgroundColor: BRAND.bg,
    borderBottomWidth: 1,
    borderBottomColor: BRAND.border,
  },
  drawerUserName: { color: BRAND.white, fontSize: 16, fontWeight: '800' },
  drawerItem: {
    minHeight:minimumTouchTarget,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 6,
  },
  drawerItemActive: { backgroundColor: BRAND.orangeSoft, borderWidth: 1, borderColor: BRAND.orange },
  drawerItemText: { color: BRAND.white, fontSize: 15, fontWeight: '600', flexShrink:1 },
  drawerItemTextActive: { color: BRAND.orange },
  drawerCountPill: { backgroundColor: BRAND.solidOrange, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  drawerCountText: { color: BRAND.onSolid, fontSize: 11, fontWeight: '800' },
  drawerFooter: { padding: 16, borderTopWidth: 1, borderTopColor: BRAND.border },
  drawerSignOutBtn: {
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  drawerSignOutText: { color: BRAND.muted, fontSize: 13, fontWeight: '700' },
});}

const THEMES={dark:{BRAND:DARK,styles:makeStyles(DARK),mode:'dark'},light:{BRAND:LIGHT,styles:makeStyles(LIGHT),mode:'light'}};
export const BRAND=DARK;
export const styles=THEMES.dark.styles;
const ThemeContext=createContext({...THEMES.dark,appearance:'dark',setAppearance:()=>{}});
export function ThemeProvider({children}){
  const system=useColorScheme();
  const [appearance,setPreference]=useState('dark');
  const changed=useRef(false);
  useEffect(()=>{
    let alive=true;
    AsyncStorage.getItem('sth.ui.appearance').then(value=>{
      if(alive&&!changed.current&&['light','dark','system'].includes(value))setPreference(value);
    }).catch(()=>{});
    return()=>{alive=false;};
  },[]);
  const mode=appearance==='system'?(system==='light'?'light':'dark'):appearance;
  const setAppearance=value=>{
    if(!['light','dark','system'].includes(value))return;
    changed.current=true;
    setPreference(value);
    AsyncStorage.setItem('sth.ui.appearance',value).catch(()=>{});
  };
  const value=useMemo(()=>({...THEMES[mode],appearance,setAppearance}),[mode,appearance]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme(){return useContext(ThemeContext);}
