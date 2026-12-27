import {DARK,LIGHT} from './src/mobilePalette.mjs';
import {minimumTouchTarget} from './src/mobileQuality.mjs';
import React,{createContext,useContext,useState,useEffect,useMemo,useRef} from 'react';
import { StyleSheet, Dimensions, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const SCREEN_WIDTH = Dimensions.get('window').width;
export const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.8, 315);
export const SUPPORT_EMAIL = 'seventhreehub@gmail.com';

export {DARK,LIGHT};
function makeStyles(BRAND){return StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND.bg },
  authContainer: { padding: 20, justifyContent: 'center', flexGrow: 1, maxWidth: 540, width: '100%', alignSelf:'center' },
  logoBlock: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  logoMain: { color: BRAND.white, fontSize: 38, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  logoSub: { color: BRAND.accent, fontSize: 19, fontWeight: '900', marginLeft: 6, letterSpacing: 2 },
  tagline: { color: BRAND.muted, textAlign: 'center', marginTop: 6, marginBottom: 26, fontSize: 14 },

  availabilitySummary:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:12,paddingHorizontal:14,
    backgroundColor:BRAND.surface,minHeight:52,paddingVertical:10,borderRadius:10,borderLeftWidth:3,borderColor:BRAND.accent},
  card: {
    backgroundColor: BRAND.surface,
    borderRadius: 11,
    padding: 16,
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
    borderRadius: 11,
    padding: 5,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  toggleBtn: { flex: 1, minWidth: 0, minHeight: minimumTouchTarget, padding: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  toggleBtnActive: { backgroundColor: BRAND.selected, borderBottomWidth: 3, borderColor: BRAND.accent },
  toggleText: { color: BRAND.white, fontWeight: '700', fontSize: 14, textAlign:'center' },

  label: { color: BRAND.white, fontSize: 14, fontWeight: '700', marginBottom: 7, marginTop: 14 },
  input: {
    backgroundColor: BRAND.bg,
    color: BRAND.white,
    borderWidth: 1,
    borderColor: BRAND.controlBorder,
    borderRadius: 9,
    minHeight: minimumTouchTarget,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
  },

  filterButton: {
    minHeight:minimumTouchTarget, paddingHorizontal:14, paddingVertical:10, gap:12,
    backgroundColor:BRAND.surfaceElevated, borderRadius:12, borderWidth:1,
    borderColor:BRAND.controlBorder, flexDirection:'row', alignItems:'center',
  },
  pickerTriggerBtn: {
    flex: 1,
    backgroundColor: BRAND.bg,
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 9,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  pickerTriggerLabel: { color: BRAND.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  pickerTriggerValue: { color: BRAND.white, fontSize: 16, fontWeight: '800', marginTop: 3 },
  nativePickerBox: {
    backgroundColor: BRAND.bg,
    borderRadius: 9,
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
    borderRadius: 9,
    marginRight: 6,
  },
  chipSelected: { borderColor: BRAND.accent, borderBottomWidth: 3, backgroundColor: BRAND.orangeSoft },
  chipText: { color: BRAND.white, textAlign:'center', fontSize: 13, fontWeight: '700' },

  primaryBtn: {
    backgroundColor: BRAND.primary,
    paddingVertical: 15,
    minHeight: minimumTouchTarget, paddingHorizontal:12, justifyContent:'center', borderRadius: 9,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: { color: BRAND.onPrimary, textAlign:'center', fontWeight: '800', fontSize: 15, letterSpacing: 0.2 },
  guestBtn: { minHeight:minimumTouchTarget, justifyContent:'center',marginTop:18,alignItems:'center',padding:10 },
  guestBtnText: { color: BRAND.muted, fontSize: 14, fontWeight: '600' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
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
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnIcon: { color: BRAND.white, fontSize: 18, fontWeight: '800' },
  headerBrand: { flexDirection:'row',alignItems:'baseline',flexShrink:1,flexWrap:'wrap' },
  headerLogo: { color: BRAND.white, fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  headerHub: { color: BRAND.accent, fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },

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
  miniBadgeText: { color: BRAND.accent, fontSize: 9, fontWeight: '800' },

  content: { flex: 1, paddingHorizontal: 16, paddingTop: 6 },
  sectionTitle: { color: BRAND.white, fontSize: 27, fontWeight: '800', marginBottom: 14, letterSpacing: -0.7, flexShrink: 1 },
  cardTag: { color: BRAND.accent, fontSize: 11, fontWeight: '800', marginBottom: 5, letterSpacing: 0.5 },
  lockedTag: { color: BRAND.muted, fontSize: 10, fontWeight: '800' },
  cardTitle: { color: BRAND.white, fontSize: 19, fontWeight: '700', lineHeight: 25, letterSpacing:-0.35, flexShrink: 1 },
  tableLine: { flexDirection:'row', alignItems:'center', paddingHorizontal:5, paddingVertical:6, gap:6 },
  tableLabel: { color:BRAND.muted, fontSize:13, fontWeight:'700' },
  tableNumber: { minWidth:28, color:BRAND.white, fontVariant:['tabular-nums'], textAlign:'right', fontSize:15, fontWeight:'600' },
  tablePoints: { color:BRAND.accent, fontVariant:['tabular-nums'], textAlign:'right', fontSize:18, fontWeight:'800' },
  sectionRow: { borderTopWidth:1, borderTopColor:BRAND.border, paddingVertical:13, gap:5 },
  byline: { color:BRAND.accent, fontWeight:'700', fontSize:14, lineHeight:20 },
  notice: { color:BRAND.white, backgroundColor:BRAND.highlight, borderLeftWidth:3, borderColor:BRAND.accent, padding:12, marginVertical:8, fontSize:14, lineHeight:21 },
  featureCard: { backgroundColor:BRAND.feature, borderColor:BRAND.featureBorder, borderTopWidth:3, borderTopColor:BRAND.accent },
  resultInput: { fontSize:19, fontWeight:'700', fontVariant:['tabular-nums'], backgroundColor:BRAND.surface },
  cardSub: { color: BRAND.muted, fontSize: 14, marginTop: 4, lineHeight: 21, flexShrink:1 },
  lockedText: { color: BRAND.accent, fontSize: 13, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusText: { color: BRAND.green, fontSize: 11, fontWeight: '800' },
  pendingStatusText: { color: BRAND.amber, fontSize: 11, fontWeight: '700', marginTop: 2 },

  secretaryBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: BRAND.border,
  },
  contactLinkText: { color: BRAND.accent, fontSize: 13, fontWeight: '700', marginTop: 4 },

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
    paddingHorizontal:6,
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
    borderRadius: 9,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BRAND.border,
  },
  membershipClub: { color: BRAND.white, flexShrink:1, fontSize: 15, fontWeight: '700' },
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
    borderRadius: 9,
    alignItems: 'center',
  },
  manageClubBtnText: { color: BRAND.accent, fontSize: 12, fontWeight: '800' },

  adminMemberBox: {
    backgroundColor: BRAND.bg,
    padding: 12,
    borderRadius: 9,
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
  previewImage: { width: '100%', height: 165, borderRadius: 9, marginTop: 10, resizeMode: 'cover' },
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

  marketplaceCardImage: { width: '100%', aspectRatio:1.65, marginBottom:9, backgroundColor:BRAND.bg, borderRadius: 9, resizeMode: 'cover' },
  marketplaceDetailImage: { aspectRatio:1.25, borderRadius:12, backgroundColor:BRAND.bg, resizeMode:'contain' },
  priceBadge: { flexShrink:1, paddingVertical: 2 },
  priceBadgeText: { color: BRAND.accent, fontSize: 26, letterSpacing:-0.5, fontWeight:'800', fontVariant:['tabular-nums'] },
  soldBadge: {
    backgroundColor: BRAND.redSoft,
    borderWidth: 1,
    borderColor: BRAND.red,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  soldBadgeText: { color: BRAND.red, fontSize: 11, fontWeight: '900' },

  postAuthor: { color: BRAND.white, flexShrink:1, fontSize: 15, fontWeight: '800' },
  postBody: { color: BRAND.white, fontSize: 16, lineHeight: 24 },
  postImage: { width: '100%', height: 210, borderRadius: 9, marginTop: 10, resizeMode: 'cover' },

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
    borderRadius: 9,
    marginBottom: 6,
  },
  drawerItemActive: { backgroundColor: BRAND.orangeSoft, borderLeftWidth: 3, borderColor: BRAND.accent },
  drawerItemText: { color: BRAND.white, fontSize: 15, fontWeight: '600', flexShrink:1 },
  drawerItemTextActive: { color: BRAND.accent, fontWeight:'800' },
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
