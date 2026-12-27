import TouchableOpacity from './src/Action';
import {sectionPath} from './src/interaction.mjs';
import {useSectionMotion} from './src/useSectionMotion';
import GrantHistory from './src/clubs/GrantHistory';
import MembershipPanel, {ClubAdminButton} from './src/clubs/MembershipPanel';
import {filterClubEvents,membershipError,membershipRoleOptions,toggleClubRole} from './src/clubs/administration.mjs';
import {authorDirectory,createLatestReads,marketplacePageSize,minimumTouchTarget,refreshReads,startupReads} from './src/mobileQuality.mjs';
import {randomUUID} from 'expo-crypto';
import {boundedMatchRequest,captureMatchRevisions,matchHasScore} from './matchEdits.mjs';
import {MatchScoreEditor} from './src/scoring/MatchScoreEditor';
import Media, { OfficialFixturePhotos, ReplyMedia } from './src/safety/Media';
import Support, {contactSupport} from './src/safety/Support';
import {Gate,Registration,CaseReview,CaseReceipts,AccountReview,PrivateLookup,JuniorSpace} from './src/safety/Access';
import React, { useState, useEffect, useEffectEvent, useMemo, useRef } from 'react';
import {
  AppState,
  Text,
  View,
  TextInput,

  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Switch,
  Animated,
  AccessibilityInfo,
  Keyboard,
  Linking,
  Modal,
  Share,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { supabase } from './supabase';
import FixtureReports from './src/resources/FixtureReports';
import FixtureExports from './src/exports/FixtureExports';
import ResultsExports from './src/exports/ResultsExports';
import { weekendSchedule } from './src/exports/report.mjs';
import RegulationsLibrary from './src/resources/RegulationsLibrary';
import { dateTimeLabel } from './src/displayDates.mjs';
import { filterMarketplace, groupMatchCards, isUpcomingFixture, scopedRecords, fixtureStatus } from './src/acceptanceLists.mjs';
import ChampionshipHub, { ChampionshipCard, useChampionshipIndex, pushChampionship } from './src/championships/ChampionshipHub';
import { AutomaticFixture, AutomaticSeason, automaticFormats } from './AutomaticStandings';
import { clubsForDirectory } from './clubDirectory';
import { adjustStandingsPoints, parseStandingsPoints } from './standingsPoints';
import {
  useTheme,
  ThemeProvider,
  DRAWER_WIDTH,
  SUPPORT_EMAIL,
} from './theme';
import {
  UK_REGIONS,
  COMPETITIONS,
  STANDINGS_REGIONS,
  LEAGUE_CATEGORY_FILTERS,
  getCompetitionCategory,
  ROSTER_ROLE_TABS,
  ANNOUNCEMENT_TARGET_ROLES,
  ITEM_CONDITIONS,
  ALL_ASSIGNABLE_ROLES,
  GLOBAL_ASSIGNABLE_ROLES,
} from './constants';
import LegalText from './LegalText';
import { selectHomeFixture } from './fixtureSelection';
import { clockLabel, defaultFixtureZone, deviceZone, fixtureDisplay, legacyTrackLabel, reminderSlots,
  trackYear, wallCandidates, wallFromInstant, wallInput, zoneOptions , trackDateKey } from './fixtureTimes.mjs';
import { shareFixtureCalendar } from './fixtureCalendar';
import { resolveDiscussionPhotos } from './discussionPhotos';
import LivePreview from './src/liveMatch/Preview';
import MyHub from './src/myHub/MyHub';
import {StandingsHeader, StandingsLine} from './StandingsTable';
import {standingsLayout} from './src/sportsPresentation.mjs';
import { ScorePanel, HomeDashboard, BottomDock, HubIcon, FixtureCard, MonthHeader, AuthBrand, DashboardSkeleton, SectionSkeleton, AppearancePicker, ClubBadge, ClubNotificationDot } from './HubUI';
import { BlurTargetView } from 'expo-blur';
import { selectHaptic, useGlassPreferences } from './GlassSurface';
import { PRIVACY_SECTIONS, TERMS_SECTIONS } from './legal';
import { getPreviewDonationPage } from './donationLink';
import { Featured } from './src/featured/Featured';
import FeaturedEditor from './src/featured/FeaturedEditor';

function SearchPicker({ label, options, selected, onSelect, multiple = false, maxOptions }) {
  const {BRAND,styles,mode}=useTheme();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ids = multiple ? selected : [selected];
  const labels = ids.map(id => options.find(o => o.id === id)?.label || id).filter(Boolean);
  const query=search.trim().toLowerCase();
  const filtered=options.filter(o=>o.label.toLowerCase().includes(query)||(maxOptions&&o.id.toLowerCase().includes(query)));
  const matches=maxOptions?filtered.slice(0,maxOptions):filtered;
  return (
    <View style={{ marginBottom: 8 }}>
      <TouchableOpacity style={styles.filterButton} accessibilityRole="button"
        accessibilityState={{ expanded: open }} onPress={() => { setOpen(!open); setSearch(''); }}>
        <View style={{flex:1}}>
          <Text style={styles.pickerTriggerLabel}>{label}</Text>
          <Text style={styles.pickerTriggerValue}>{labels.length ? labels.join(', ') : 'Select'}</Text>
        </View>
        <View style={{transform:[{rotate:open?'-90deg':'90deg'}]}}>
          <HubIcon name="arrow" color={BRAND.accent} size={18}/>
        </View>
      </TouchableOpacity>
      {open && (
        <View style={styles.adminMemberBox}>
          <TextInput accessibilityLabel={'Search '+label.toLowerCase()} keyboardAppearance={mode} style={styles.input} placeholder="Search options" placeholderTextColor={BRAND.muted}
            value={search} onChangeText={setSearch} autoCapitalize="none" />
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ maxHeight: 240 }}>
            {matches.length === 0 && <Text style={styles.cardSub}>No matching options.</Text>}
            {filtered.length>matches.length&&<Text style={styles.cardSub}>Search for more locations.</Text>}
            {matches.map(o => (
              <TouchableOpacity key={o.id} style={{minHeight:minimumTouchTarget,justifyContent:'center',paddingVertical:8,borderBottomWidth:1,borderBottomColor:BRAND.border}}
                accessibilityRole="button" accessibilityState={{ selected: ids.includes(o.id) }}
                onPress={() => { onSelect(o.id); if (!multiple) { setOpen(false); setSearch(''); } }}>
                <Text style={{ color: ids.includes(o.id) ? BRAND.accent : BRAND.white }}>{ids.includes(o.id) ? '✓ ' : ''}{o.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Close '+label.toLowerCase()+' choices'} style={styles.smallOrangeBtn} onPress={() => {Keyboard.dismiss();setOpen(false);}}>
            <Text style={styles.smallOrangeBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function ListFeedback({state,label,empty,onRetry}){
  const {styles,BRAND}=useTheme();
  if(state==='ready')return empty?<Text style={[styles.cardSub,{paddingVertical:18,textAlign:'center'}]}>{empty}</Text>:null;
  if(state==='error')return <View style={styles.card}>
    <Text accessibilityLiveRegion="polite" style={styles.notice}>{label} could not load. Check your connection and try again.</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Retry '+label.toLowerCase()} style={styles.backBtn} onPress={onRetry}>
      <Text style={styles.backBtnText}>Try again</Text>
    </TouchableOpacity>
  </View>;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={'Loading '+label.toLowerCase()} style={[styles.sectionRow,{alignItems:'center'}]}>
    <View accessible={false} style={{width:'100%',gap:9,paddingBottom:6}}>
      {['58%','94%','72%'].map(width=><View key={width} style={{height:12,width,borderRadius:4,backgroundColor:BRAND.border}}/>)}
    </View>
    <Text style={styles.cardSub}>Loading {label.toLowerCase()}…</Text>
  </View>;
}

function MarketplacePreview({uri}){
  const {styles,BRAND}=useTheme();
  const [failed,setFailed]=useState(null);
  if(uri&&failed!==uri)return <Image accessible={false} source={{uri}} resizeMethod="resize"
    style={styles.marketplaceCardImage} onError={()=>setFailed(uri)}/>;
  return <View accessible={false} style={{minHeight:108,backgroundColor:BRAND.surfaceElevated,borderRadius:16,
    marginBottom:10,alignItems:'center',justifyContent:'center',padding:10}}>
    <HubIcon name="market" color={BRAND.muted} size={30}/>
    <Text style={styles.cardSub}>{uri?'Preview unavailable':'No listing photos'}</Text>
  </View>;
}

function fixtureShareTime(event) {
  const times=fixtureDisplay(event,event.event_timezone);
  return times.track||times.compact;
}

function FixtureStart({event,viewer}) {
  const {styles}=useTheme();
  const times=fixtureDisplay(event,viewer);
  return <View>
    <Text style={styles.cardSub}>{times.local?'Track time · ':''}{times.track||times.compact}</Text>
    {!!times.local&&<Text style={styles.cardSub}>Your local time · {times.local}</Text>}
    {!!event.timezone_review_reason&&<Text style={styles.cardSub}>Track timezone awaiting confirmation</Text>}
  </View>;
}

const GRANT_OPTIONS = [
  {id:'manage_fixtures',label:'Manage fixtures',scopes:['club','league','region','global']},
  {id:'manage_standings',label:'Manage standings',scopes:['league','region','global']},
  {id:'post_news',label:'Post news',scopes:['global']},
  {id:'manage_featured_content',label:'Manage Featured Content',scopes:['global']},
  {id:'moderate_content',label:'Moderate content',scopes:['global']},
  {id:'manage_members',label:'Review membership requests and basic roles',scopes:['club','region','global']},
  {id:'manage_clubs',label:'Manage club contact details',scopes:['club','region','global']},
  {id:'send_notifications',label:'Send club notifications',scopes:['club','region','global']},
];
const REACTION_EMOJIS = [
  { key: 'like', emoji: '👍' },
  { key: 'fast', emoji: '🏁' },
  { key: 'fire', emoji: '🔥' },
  { key: 'clap', emoji: '👏' },
];

const CURRENT_YEAR = new Date().getFullYear();
const STANDINGS_SEASONS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

const NEWS_CATEGORIES = ['General', 'Rules', 'Events', 'Cancellations'];
const REMINDER_PREFIX = 'sth-reminder:';

const DONATION_PAGE = getPreviewDonationPage(
  process.env.EXPO_PUBLIC_PHASE3_TEST,
  process.env.EXPO_PUBLIC_DONATION_URL,
);


const REPORT_REASONS = [
  'Safeguarding concern',
  'Spam or scam',
  'Abusive or offensive',
  'Unsafe or inappropriate',
  'Something else',
];

// Sort competitions & filter tabs alphabetically (keeping 'All' first)
const SORTED_COMPETITIONS = [...COMPETITIONS].sort((a, b) => a.localeCompare(b));
const SORTED_LEAGUE_FILTERS = [
  'All',
  ...LEAGUE_CATEGORY_FILTERS.filter((c) => c !== 'All').sort((a, b) => a.localeCompare(b)),
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function setDevicePushBinding(userId, token, register) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const { data, error } = await supabase.rpc('set_device_push_binding', {
      p_user_id: userId,
      p_token: token,
      p_register: register,
    }).abortSignal(controller.signal);
    return !error && data === true;
  } catch (_error) {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function MainApp({ sharedContent,access }) {
  const junior=access.band==='junior';
  const adult=access.band==='adult';
  const marketOpen=adult&&access.marketplace===true;
  const forumOpen=adult&&access.community===true;
  const [ageBand,setAgeBand]=useState(null);
  const [juniorRows,setJuniorRows]=useState([]);
  const {BRAND,styles,mode}=useTheme();
  const insets = useSafeAreaInsets();
  const {width,fontScale}=useWindowDimensions();
  const compactHeader=(width-32)/Math.max(fontScale,1)<265;

  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const authIdentity = useRef({ userId: undefined, revision: 0 });
  const [beginRead]=useState(()=>createLatestReads(()=>authIdentity.current.revision));
  const [listRead,setListRead]=useState({});
  const [refreshNotice,setRefreshNotice]=useState(null);
  const refreshBusy=useRef(false);
  const devicePushBinding = useRef({
    token: /** @type {string | null} */ (null),
    pending: Promise.resolve(),
    signingOut: false,
  });
  const activeUserId = session?.user?.id || null;
  const [isGuest, setIsGuest] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalView, setLegalView] = useState(null);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [adminReports, setAdminReports] = useState([]);

  const creatingProfileRef = useRef(false);
  const [newsPosts, setNewsPosts] = useState([]);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [newsCategory, setNewsCategory] = useState('General');
  const [newsPushAll, setNewsPushAll] = useState(false);
  const [newsAudience,setNewsAudience]=useState('public');
  const [newsTargets,setNewsTargets]=useState([]);
  const newsWriteBusy=useRef(false);
  const [postingNews, setPostingNews] = useState(false);
  const [followedClubIds, setFollowedClubIds] = useState([]);
  const [matchFollows,setMatchFollows]=useState([]);
  const [matchFollowsLoaded,setMatchFollowsLoaded]=useState(false);
  const [savingMatchFollow,setSavingMatchFollow]=useState(false);
  const [onlyFollowedMatches,setOnlyFollowedMatches]=useState(false);
  const matchFollowBusy=useRef(false);
  const matchFollowRequest=useRef(0);
  const fixtureWriteBusy=useRef(false);
  const fixtureCreateAttempt=useRef(null);
  const fixtureEditBase=useRef(null);
  const [matchConnection,setMatchConnection]=useState('checking');
  const [onlyMyClubs, setOnlyMyClubs] = useState(false);
  const [matchRemindersOn, setMatchRemindersOn] = useState(true);

  // Auth form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signInPassword=useRef(null);
  const [fullName, setFullName] = useState('');
  const [selectedClubIds, setSelectedClubIds] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState(['spectator']);

  // Navigation & Drawer
  const [activeSection, setActiveSection] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [slideAnim] = useState(()=>new Animated.Value(-DRAWER_WIDTH));
  const [pageMotion]=useState(()=>new Animated.Value(1));
  const mainScroll=useRef(null);
  const [featuredEditId,setFeaturedEditId]=useState(null);
  const [featuredRefresh,setFeaturedRefresh]=useState(0);
  const [regulationsRefresh,setRegulationsRefresh]=useState(0);
  const [reduceMotion,setReduceMotion]=useState(true);
  const [keyboardVisible,setKeyboardVisible]=useState(false);
  const blurTarget=useRef(null);
  const [dockHeight,setDockHeight]=useState(82);
  const [homeDataLoading,setHomeDataLoading]=useState(true);
  const [clubLogoPaths,setClubLogoPaths]=useState({});
  const [logoBusy,setLogoBusy]=useState(false);
  const logoBusyRef=useRef(false);
  const logoRequest=useRef(0);
  const rosterReadSequence=useRef(0);
  const {glassEnabled,hapticsEnabled,reduceTransparency,setGlassEnabled,setHapticsEnabled}=useGlassPreferences();
  useEffect(()=>{
    let mounted=true;
    AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(mounted)setReduceMotion(v);}).catch(()=>{});
    const motion=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduceMotion);
    const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboardVisible(true));
    const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboardVisible(false));
    return()=>{mounted=false;motion.remove();show.remove();hide.remove();};
  },[]);
  const [alertsExpanded,setAlertsExpanded]=useState(false);

  // Match Centre & Live Scoring state
  const [matchCentreTab, setMatchCentreTab] = useState('upcoming');
  const [expandedMonths, setExpandedMonths] = useState({});
  const [editingFixtureDetails, setEditingFixtureDetails] = useState(null);
  const [membershipBusyId, setMembershipBusyId] = useState(null);
  const [membershipRefresh,setMembershipRefresh]=useState(0);
  const [clubEventPeriod,setClubEventPeriod]=useState('upcoming');
  const [clubEventSearch,setClubEventSearch]=useState('');
  const availabilityWrites=useRef(new Set());
  const [savingAvailability,setSavingAvailability]=useState([]);
  const membershipWriteBusy = useRef(false);
  const [leagueCategoryFilter, setLeagueCategoryFilter] = useState('All');
  const [selectedArchiveYear, setSelectedArchiveYear] = useState(new Date().getFullYear());
  const [viewingMatchId, setViewingMatchId] = useState(null);
  const [viewingChampionshipId, setViewingChampionshipId] = useState(null);
  const [championshipRefresh, setChampionshipRefresh] = useState(0);
  const [championshipReminderMeetings, setChampionshipReminderMeetings] = useState([]);
  const [editingMatchReport, setEditingMatchReport] = useState(false);
  const [scorekeeperSearchInput, setScorekeeperSearchInput] = useState('');
  const [deletingMatch, setDeletingMatch] = useState(false);

  // Fixture Creator & Address Lookup state
  const [creatingFixtureInHub, setCreatingFixtureInHub] = useState(false);
  const [fixtureClubIds, setFixtureClubIds] = useState([]);
  const [fixtureScoreMode, setFixtureScoreMode] = useState('team');
  const [venueSearchResults, setVenueSearchResults] = useState([]);
  const [searchingVenue, setSearchingVenue] = useState(false);
  const [selectedVenueCoords, setSelectedVenueCoords] = useState(null);

  // League Standings state (Season, Region, League, P & Pts)
  const initialRegionGroup = STANDINGS_REGIONS[0];
  const initialSortedLeagues = [...(initialRegionGroup?.leagues || [])].sort((a, b) =>
    a.localeCompare(b)
  );
  const [standingsRows, setStandingsRows] = useState([]);
  const [leagueCatalog, setLeagueCatalog] = useState([]);
  const [creatingLeague, setCreatingLeague] = useState(false);
  const [leagueNameDraft, setLeagueNameDraft] = useState('');
  const [leagueGroupDraft, setLeagueGroupDraft] = useState('North & Scotland');
  const [leagueRegionDraft, setLeagueRegionDraft] = useState('North & Scotland');
  const [leagueStandingsDraft, setLeagueStandingsDraft] = useState(true);
  const [savingLeague, setSavingLeague] = useState(false);
  const [selectedStandingsSeason, setSelectedStandingsSeason] = useState(CURRENT_YEAR);
  const [selectedStandingsRegion, setSelectedStandingsRegion] = useState(
    initialRegionGroup?.region || 'North & Scotland'
  );
  const [selectedStandingsLeague, setSelectedStandingsLeague] = useState(
    initialSortedLeagues[0] || 'North & Scotland League'
  );
  const [automaticSelection, setAutomaticSelection] = useState(null);
  const [automaticRefresh, setAutomaticRefresh] = useState(0);
  const standingsLeagueEntry = leagueCatalog.find(league => league.name === selectedStandingsLeague);
  const automaticLeagueId = selectedStandingsSeason >= 2027 && automaticFormats[selectedStandingsLeague]
    ? standingsLeagueEntry?.id : null;
  const automaticKey = automaticLeagueId ? automaticLeagueId + ':' + selectedStandingsSeason : null;
  const automaticSeason = automaticKey && automaticSelection?.key === automaticKey ? automaticSelection.season : null;
  const autoLookup = automaticKey && automaticSelection?.key === automaticKey ? automaticSelection : null;
  const canUseManualStandings = !automaticKey || (autoLookup && !autoLookup.error && !automaticSeason?.automatic);
  useEffect(() => {
    if (activeSection !== 'standings' || !automaticLeagueId) return;
    let current = true;
    supabase.from('standings_seasons').select('*').eq('league_id', automaticLeagueId)
      .eq('season_year', selectedStandingsSeason).maybeSingle().then(({ data, error }) => {
        if (current) setAutomaticSelection({ key: automaticKey, season: data, error });
      });
    return () => { current = false; };
  }, [activeSection, automaticLeagueId, automaticKey, selectedStandingsSeason, automaticRefresh]);
  const [addingStandingRow, setAddingStandingRow] = useState(false);
  const [stTeamName, setStTeamName] = useState('');
  const [stPlayed, setStPlayed] = useState('0');
  const [stPoints, setStPoints] = useState('0');
  const [savingStandings, setSavingStandings] = useState(false);
  const standingsWriteBusy=useRef(false);
  const [standingEditId,setStandingEditId]=useState(null);

  // Club Directory & My Clubs state
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedClubRegion, setSelectedClubRegion] = useState(null);
  const [clubTask,setClubTask]=useState('');
  const [toolId,setToolId]=useState(null);
  const [filters,setFilters]=useState({});
  const [clubPanel,setClubPanel]=useState(null);
  const [viewingClub, setViewingClub] = useState(null);
  const [rosterRoleFilter, setRosterRoleFilter] = useState('all');
  const [managingClub, setManagingClub] = useState(null);
  const [editSecretaryContact, setEditSecretaryContact] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  // Club Announcements
  const [clubAnnouncements, setClubAnnouncements] = useState([]);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState([]);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTargetRoles, setAnnTargetRoles] = useState(['rider', 'volunteer', 'manager']);
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // CS Marketplace
  const [rawListings, setListings] = useState([]);
  const blockListRevision = useRef(0);
  const [blockedUserIds, setBlockedUserIds] = useState([]);
  const listings = rawListings.filter((l) => !blockedUserIds.includes(l.seller_id));
  const [marketplaceFilter, setMarketplaceFilter] = useState('available');
  const [marketplaceSearch, setMarketplaceSearch] = useState('');
  const [marketplaceLimit,setMarketplaceLimit]=useState(marketplacePageSize);
  const [creatingListing, setCreatingListing] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [deletingListing, setDeletingListing] = useState(false);
  const listingWriteInProgress = useRef(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCondition, setItemCondition] = useState('Used - Good');
  const [itemDescription, setItemDescription] = useState('');
  const [itemContact, setItemContact] = useState('');
  const [listingContact, setListingContact] = useState(null);
  const [contactDraft, setContactDraft] = useState('');
  const [savingListingContact, setSavingListingContact] = useState(false);
  const [loadingListingDetail, setLoadingListingDetail] = useState(false);
  const listingDetailRequest = useRef(0);
  const [postingListing, setPostingListing] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [listingComments, setListingComments] = useState([]);
  const [newListingComment, setNewListingComment] = useState('');
  const [sendingListingComment, setSendingListingComment] = useState(false);

  // Settings, Suggestions & Admin
  const [personalRefresh,refreshPersonal]=useState(0);
  const [settingsSubPage, setSettingsSubPage] = useState('menu');
  const [editFullName, setEditFullName] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [suggestionText, setSuggestionText] = useState('');
  const [sendingSuggestion, setSendingSuggestion] = useState(false);
  const [adminSuggestions, setAdminSuggestions] = useState([]);
  const [suggestionTab, setSuggestionTab] = useState('open');
  const [suggestionPage, setSuggestionPage] = useState(0);
  const [suggestionCount, setSuggestionCount] = useState(0);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionLoadError, setSuggestionLoadError] = useState('');
  const [dismissingSuggestion, setDismissingSuggestion] = useState(null);
  const suggestionRequest = useRef(0);
  const suggestionWrite = useRef(false);
  const suggestionPageSize = 20;
  const [adminAuditLogs, setAdminAuditLogs] = useState([]);
  const [correctedName,setCorrectedName] = useState('');
  const [nameCorrectionReason,setNameCorrectionReason] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminPage, setAdminPage] = useState(null);
  const adminListOffset = useRef(0);
  const adminScrollOffset = useRef(0);
  function showAdminPage(page) {
    setAdminPage(page);
    mainScroll.current?.scrollTo({y:0,animated:false});
  }
  function returnToAdminUsers() {
    setSelectedAdminUser(null);
    requestAnimationFrame(() => mainScroll.current?.scrollTo({y:adminListOffset.current,animated:false}));
  }
  const [selectedAdminUser, setSelectedAdminUser] = useState(null);
  const [adminGrants,setAdminGrants]=useState([]);
  const [grantPermission,setGrantPermission]=useState('manage_fixtures');
  const [grantScope,setGrantScope]=useState('club');
  const [grantValue,setGrantValue]=useState('');
  const [savingGrant,setSavingGrant]=useState(false);
  const grantWriteBusy=useRef(false);
  const [adminAssignClubId, setAdminAssignClubId] = useState(null);

  // Core Data
  const [clubs, setClubs] = useState([]);
  const [channels, setChannels] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [userClubMemberships, setUserClubMemberships] = useState([]);
  const [allProfiles, setAllProfiles] = useState([]);
  const [allUserRoles, setAllUserRoles] = useState([]);
  const [publicClubLeaders, setPublicClubLeaders] = useState([]);

  // Training & Match Scheduling
  const [clubEvents, setClubEvents] = useState([]);
  const [eventAvailability, setEventAvailability] = useState([]);
  const [newEventType, setNewEventType] = useState('match');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [selectedCompetition, setSelectedCompetition] = useState(SORTED_COMPETITIONS[0]);
  const [customCompetition, setCustomCompetition] = useState('');
  const [fixtureDay,setFixtureDay]=useState(()=>wallFromInstant(new Date(),deviceZone()).toISOString().slice(0,10));
  const [fixtureTime,setFixtureTime]=useState('14:00');
  const [fixtureZoneOverride,setFixtureZoneOverride]=useState('');
  const [fixtureFold,setFixtureFold]=useState('');
  const [fixtureTimingEdited,setFixtureTimingEdited]=useState(false);
  const [clock,setClock]=useState(()=>({zone:deviceZone(),now:Date.now()}));
  const [timezoneTarget,setTimezoneTarget]=useState('');
  const eventDateTime=wallInput(fixtureDay,fixtureTime);
  useEffect(()=>{
    const sync=()=>setClock({zone:deviceZone(),now:Date.now()});
    const app=AppState.addEventListener('change',state=>{if(state==='active')sync();});
    const timer=setInterval(sync,60000);
    return ()=>{app.remove();clearInterval(timer);};
  },[]);
  function resetFixtureTime() {
    setFixtureDay(wallFromInstant(new Date(),clock.zone).toISOString().slice(0,10));
    setFixtureTime('14:00');
    setFixtureTimingEdited(false);
    setFixtureZoneOverride('');
    setFixtureFold('');
    setShowDatePicker(false);
    setShowTimePicker(false);
  }
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [newEventVenue, setNewEventVenue] = useState('');
  const [creatingEvent, setCreatingEvent] = useState(false);

  // Discussions, Emoji Reactions & Threaded Replies
  const [selectedChannel, setSelectedChannel] = useState(null);
  const channelReadRequest = useRef(0);
  const [threads, setThreads] = useState([]);
  const [threadsRead,setThreadsRead]=useState('idle');
  const [threadReactions, setThreadReactions] = useState([]);
  const [threadCommentCounts, setThreadCommentCounts] = useState({});
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [newThreadFirstPost, setNewThreadFirstPost] = useState('');
  const [creatingThread, setCreatingThread] = useState(false);
  const [selectedThread, setSelectedThread] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postsRead,setPostsRead]=useState('idle');
  const threadReadRequest = useRef(0);
  const blockedAuthors=useMemo(()=>new Set(blockedUserIds),[blockedUserIds]);
  const visibleThreads=useMemo(()=>threads.filter(thread=>!blockedAuthors.has(thread.author_id)),[threads,blockedAuthors]);
  const visibleListingComments=useMemo(()=>listingComments.filter(comment=>!blockedAuthors.has(comment.author_id)),
    [listingComments,blockedAuthors]);
  const {topLevelPosts,repliesByParent,originalPost}=useMemo(()=>{
    const topLevelPosts=[];
    const repliesByParent=new Map();
    for(const post of posts){
      if(blockedAuthors.has(post.author_id))continue;
      if(!post.parent_post_id)topLevelPosts.push(post);
      else {
        if(!repliesByParent.has(post.parent_post_id))repliesByParent.set(post.parent_post_id,[]);
        repliesByParent.get(post.parent_post_id).push(post);
      }
    }
    return {topLevelPosts,repliesByParent,originalPost:posts.find(post=>!post.parent_post_id)?.id};
  },[posts,blockedAuthors]);

  // Remember the "match reminders" switch between app launches
  useEffect(() => {
    AsyncStorage.getItem('sth.matchReminders')
      .then((v) => {
        if (v === 'off') setMatchRemindersOn(false);
      })
      .catch(() => {});
  }, []);

  // Serialise native reminder writes so a refresh cannot overlap sign-out or a
  // newer availability response.
  const runReminderSync=useEffectEvent(isCurrent=>syncMatchReminders(isCurrent));
  const reminderSync = useRef(Promise.resolve());
  useEffect(() => { void fetchChampionshipReminders(); }, [activeUserId,clubEvents,championshipRefresh]);
  useEffect(() => {
    const revision = authIdentity.current.revision;
    let cancelled = false;
    const isCurrent = () => !cancelled && authIdentity.current.revision === revision;
    reminderSync.current = reminderSync.current.then(() => runReminderSync(isCurrent));
    return () => { cancelled = true; };
  }, [clubEvents, eventAvailability, matchRemindersOn, activeUserId, championshipReminderMeetings]);
  const [replyingToPost, setReplyingToPost] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [notificationResponse, setNotificationResponse] = useState(null);
  const handledNotification = useRef(null);
  const handledShare = useRef(null);
  const announcementBusy = useRef(false);
  const availabilityPushBusy = useRef(false);

  function buildAppDeepLink(routePath) {
    return `seventhreehub://${routePath}`;
  }

  async function handleShareLink(title, summary, routePath) {
    const deepLink = buildAppDeepLink(routePath);
    const webLink=process.env.EXPO_PUBLIC_PHASE3_TEST!=='1'&&routePath.startsWith('match/')
      ? '\nView fixture: https://seventhree-hub-web.stripedsnipe17.chatgpt.site/#matches/'+encodeURIComponent(routePath.slice(6)) : '';
    try {
      await Share.share({
        title,
        message: `${title}\n${summary ? `${summary}\n` : ''}Open in SevenThree Hub: ${deepLink}${webLink}`,
        url: deepLink,
      });
    } catch (_err) {}
  }

  function openExternalMapDirections(venueText, lat = null, lng = null) {
    const query =
      lat && lng
        ? `${lat},${lng}`
        : encodeURIComponent(venueText || 'Cycle Speedway Track');
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?q=${query}`
        : `https://www.google.com/maps/search/?api=1&query=${query}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('Map Unavailable', `Address: ${venueText}`);
    });
  }

  async function searchVenueAddress(queryText) {
    if (!queryText.trim()) return;
    setSearchingVenue(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(
        queryText.trim()
      )}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SevenThreeHubApp/1.0' },
      });
      const json = await res.json();
      setVenueSearchResults(Array.isArray(json) ? json : []);
    } catch (_err) {
      Alert.alert('Address Lookup', 'Could not fetch address suggestions right now.');
    }
    setSearchingVenue(false);
  }

  async function recordAuditLog(action, entityType, entityId, details) {
    try {
      if (!session?.user?.id) return;
      await supabase.from('audit_logs').insert({
        actor_id: session.user.id,
        actor_name: userProfile?.full_name || session.user.email || 'Member',
        action,
        entity_type: entityType,
        entity_id: entityId ? String(entityId) : null,
        details: details || null,
      });
    } catch (_err) {}
  }

  function openDrawer() {
    slideAnim.setValue(-DRAWER_WIDTH);
    setDrawerOpen(true);
    if(reduceMotion){slideAnim.setValue(0);return;}
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 3,
      speed: 16,
    }).start();
  }

  function closeDrawer(callback) {
    if(reduceMotion){setDrawerOpen(false);if(typeof callback==='function')callback();return;}
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setDrawerOpen(false);
      if (typeof callback === 'function') callback();
    });
  }

  function closeDiscussionThread() {
    threadReadRequest.current += 1;
    setSelectedThread(null);
    setReplyingToPost(null);
    setPosts([]);
  }

  function navigateFromDrawer(sectionKey) {
    closeDrawer(()=>navigateToSection(sectionKey));
  }
  const personalMatchOrigin=useRef(null);
  function navigateToSection(sectionKey) {
      if(sectionKey===activeSection&&['home','news','standings'].includes(sectionKey)){
        mainScroll.current?.scrollTo({y:0,animated:!reduceMotion});
        return;
      }
      personalMatchOrigin.current=null;
      if (toolId) setEditingFixtureDetails(null);
      setToolId(null);
      Keyboard.dismiss();
      setActiveSection(sectionKey);
      setRefreshNotice(null);
      if(sectionKey==='home'){
        setViewingChampionshipId(null);
        setViewingMatchId(null);
        setEditingFixtureDetails(null);
        setCreatingFixtureInHub(false);
        fetchNews();
      }
      if (sectionKey === 'hub') {
        setViewingChampionshipId(null);
        setViewingMatchId(null);
        setCreatingFixtureInHub(false);
        setEditingFixtureDetails(null);
      }
      if (sectionKey === 'delegated_admin') void fetchAdminGrants();
      if (sectionKey === 'forums') {
        channelReadRequest.current += 1;
        setSelectedChannel(null);
        closeDiscussionThread();
      }
      if (sectionKey === 'marketplace') {
        closeListingDetail();
        resetListingForm();
      }
      if (sectionKey === 'directory') {
        setSelectedCountry(null);
        setSelectedClubRegion(null);
        setViewingClub(null);
        setManagingClub(null);
      }
      if (sectionKey === 'my_clubs') {
        setViewingClub(null);
        setManagingClub(null);
        fetchClubEventsAndAvailability();
      }
      if (sectionKey === 'settings') setSettingsSubPage('menu');
      if (sectionKey === 'news') fetchNews();
      if (sectionKey === 'manage_featured') fetchAdminGrants();
      if (sectionKey === 'moderation') fetchAdminReports();
      if (sectionKey === 'admin') {
        setAdminPage(null);
        setSelectedAdminUser(null);
        fetchPublicData();
        fetchAdminSuggestions();
        fetchAdminGrants();
        fetchAdminAuditLogs();
        fetchAdminReports();
      }
  }

  // Subscribe once. Supabase API calls run in a separate effect, outside
  // the auth callback, and only when the authenticated identity changes.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      const nextUserId = nextSession?.user?.id || null;
      if (authIdentity.current.userId !== nextUserId) {
        authIdentity.current = { userId: nextUserId, revision: authIdentity.current.revision + 1 };
        setUserProfile(null);
        setToolId(null);setClubTask('');setFilters({});
        setUserClubMemberships([]);
        setAllProfiles([]);
        setAllUserRoles([]);
        setClubEvents(events => events.filter(event => event.event_type === 'match'));
        setChannels(channels => channels.filter(channel => channel.scope !== 'club'));
        setViewingClub(null);
        setManagingClub(null);
        setAnnTitle('');
        setAnnBody('');
        setEventAvailability([]);
        setClubAnnouncements([]);
        setDismissedAnnouncementIds([]);
        setBlockedUserIds([]);
        setFollowedClubIds([]);
        setHomeDataLoading(true);
        setMatchFollows([]);setMatchFollowsLoaded(false);setOnlyFollowedMatches(false);matchFollowRequest.current+=1;
        suggestionRequest.current += 1;
        setAdminSuggestions([]);
        setAdminGrants([]);
        setGrantValue('');
        setNewsPosts([]);
        setNewsTitle('');setNewsBody('');setNewsAudience('public');setNewsTargets([]);setNewsPushAll(false);
        setSuggestionTab('open');
        setSuggestionPage(0);
        setSuggestionCount(0);
        setSuggestionLoading(false);
        setSuggestionLoadError('');
        setDismissingSuggestion(null);
        setAdminAuditLogs([]);
        setAdminReports([]);
        setReportTarget(null);
        setJuniorRows([]);
        setSelectedAdminUser(null);
        setAdminSearch('');
        setAdminPage(null);
        setMarketplaceSearch('');
        setMarketplaceLimit(marketplacePageSize);
        setListings([]);
        setStandingsRows([]);
        setListRead({});
        setRefreshNotice(null);
        refreshBusy.current=false;
        setRefreshing(false);
        setEditFullName('');
        listingDetailRequest.current += 1;
        setListingComments([]);
        setListingContact(null);
        setContactDraft('');
        resetListingForm();
        setNewListingComment('');
        setSelectedListing(null);
        setLoadingListingDetail(false);
        setSelectedChannel(null);
        closeDiscussionThread();
        setThreads([]);
        setThreadReactions([]);
        setThreadCommentCounts({});
        setNewThreadTitle('');
        setNewThreadFirstPost('');
        setReplyText('');
        setEditingMatchReport(false);
        setCreatingEvent(false);
        fixtureEditBase.current=null;
        fixtureCreateAttempt.current=null;
        setOnlyMyClubs(false);
        setExpandedMonths({});
        setEditingFixtureDetails(null);
        setMembershipBusyId(null);
        setSavingAvailability([]);
        setCreatingLeague(false);
        setLeagueNameDraft('');
        setAddingStandingRow(false);setStandingEditId(null);setStTeamName('');setStPlayed('0');setStPoints('0');
      }
      setSession(nextSession);
      if (nextSession) setIsGuest(false);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadForIdentity = useEffectEvent(async (userId, revision) => {
    const current=()=>authIdentity.current.revision===revision;
    try {
      if(userId)await fetchUserProfile(userId);
      if(!current())return;
      const results=await Promise.all([
        ...startupReads.map(key=>readScreenData(key,userId)),
        ...(userId?[fetchBlockedUsers(userId),fetchFollowedClubs(userId),fetchMatchFollows(userId)]:[]),
      ]);
      if(!current())return;
      if(results.includes(false))setRefreshNotice({section:'home',message:'Some sections could not load. Pull down to try again.'});
      if(userId)void registerForPushNotificationsAsync(userId);
    } catch {
      if(current())setRefreshNotice({section:'home',message:'Some sections could not load. Pull down to try again.'});
    } finally {
      if(current())setHomeDataLoading(false);
    }
  });
  useEffect(() => {
    if(authReady)void loadForIdentity(activeUserId,authIdentity.current.revision);
  }, [authReady,activeUserId]);

  // Gate keys the entire signed-in tree by access, including both switches.
  const loadListForScreen=useEffectEvent(section=>{
    if(section==='standings')void fetchLeagueStandings();
    if(section==='marketplace'&&marketOpen)void fetchMarketplaceListings();
  });
  useEffect(()=>{
    if(authReady)loadListForScreen(activeSection);
  },[authReady,activeSection,activeUserId,marketOpen]);

  async function registerForPushNotificationsAsync(userId) {
    const revision=authIdentity.current.revision;
    const binding = devicePushBinding.current;
    const current = () => !!userId && !binding.signingOut &&
      authIdentity.current.userId === userId && authIdentity.current.revision === revision;
    try {
      if(!current())return null;
      if (!Device.isDevice) return null;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'SevenThree Hub alerts',
          // AndroidImportance is re-exported through Expo's TypeScript barrel.
          // eslint-disable-next-line import/namespace
          importance: Notifications.AndroidImportance.DEFAULT,
        });
        if (!current()) return null;
      }
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if(!current())return null;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (!current()||finalStatus !== 'granted') return null;

      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      if (!projectId) return null;

      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      const token = tokenData.data;
      if (!current() || !token) return null;
      const register = binding.pending.then(() => {
        if (!current()) return false;
        binding.token = token;
        return setDevicePushBinding(userId, token, true);
      });
      binding.pending = register.then(() => {});
      const registered = await register;
      return registered && current() ? token : null;
    } catch (_err) {
      return null;
    }
  }

  // Push notifications are sent by a secure server function, never from the phone.
  async function requestServerPush(payload) {
    try {
      const {data,error}=await supabase.functions.invoke('send-push-acceptance',{body:payload});
      if(error||!data?.ok)return {ok:false};
      return {...data,ok:true,partial:!data.simulated&&Number(data.sent)<Number(data.recipients)};
    }catch(_err){return {ok:false};}
  }

  function jumpToClubHubById(clubId) {
    const targetClub = clubs.find((c) => c.id === clubId);
    if (!targetClub) return;
    setActiveSection('my_clubs');
    setManagingClub(null);
    setRosterRoleFilter('all');
    setClubPanel(null);
    setViewingClub(targetClub);
    fetchClubEventsAndAvailability();
  }

  async function fetchPublicData() {
    const signedIn = !!authIdentity.current.userId;
    const current=beginRead('directory');
    const logoRead = ++logoRequest.current;
    const rosterRead=++rosterReadSequence.current;
    const [clubsResult, logosResult, channelsResult, leadersResult, profilesResult, rolesResult] = await Promise.all([
      supabase.from('clubs').select('*').order('name'),
      supabase.from('club_logos').select('club_id,object_path'),
      forumOpen ? supabase.from('discussion_channels').select('*').order('scope').order('title') : {data:[]},
      supabase.from('club_leaders_public').select('club_id,full_name,roles'),
      signedIn ? supabase.rpc('app_list_profiles') : null,
      signedIn ? supabase.from('user_roles').select('id,user_id,club_id,roles,status,membership_revision') : null,
    ]);

    if(!current())return;
    if (logosResult.data && logoRead === logoRequest.current) {
      setClubLogoPaths(Object.fromEntries(logosResult.data.map(row => [row.club_id, row.object_path])));
    }
    if (clubsResult.data) {
      setClubs(clubsResult.data);
      if (clubsResult.data.length) setAdminAssignClubId(current => current || clubsResult.data[0].id);
    }
    if (channelsResult.data) setChannels(channelsResult.data);
    if (leadersResult.data) setPublicClubLeaders(leadersResult.data);
    if (rosterReadSequence.current!==rosterRead)return;
    if (signedIn) setAllProfiles(profilesResult.data || []);
    if (signedIn) setAllUserRoles(rolesResult.data || []);
    if(signedIn){
      const {data}=await supabase.rpc('junior_memberships');
      if(current()&&rosterReadSequence.current===rosterRead)setJuniorRows(data||[]);
    }
    return ![clubsResult,logosResult,channelsResult,leadersResult,profilesResult,rolesResult].some(result=>result?.error);
  }

  async function fetchLeagueCatalog() {
    const current=beginRead('catalog');
    const { data, error } = await supabase.from('leagues').select('id,name,standings_group,region,in_standings,fixture_timezone,archived_at').order('name');
    if(current()&&!error&&data)setLeagueCatalog(data);
    return !error;
  }

  async function saveTimezone(table,id,zone) {
    const column=table==='clubs'?'track_timezone':'fixture_timezone';
    const { data,error }=await supabase.from(table).update({[column]:zone||null}).eq('id',id).select('id').maybeSingle();
    if(error||!data) return Alert.alert('Could not save timezone',error?.message||'You do not have permission to update this setting.');
    await recordAuditLog('update_fixture_timezone_default',table,id,zone||'Default cleared');
    if(table==='clubs') {
      setClubs(current=>current.map(club=>club.id===id?{...club,track_timezone:zone||null}:club));
      setManagingClub(current=>current?.id===id?{...current,track_timezone:zone||null}:current);
    } else await fetchLeagueCatalog();
  }

  function changeLeagueStatus(league,action) {
    if (!isGlobalAdmin || isGuest) return;
    const remove=action==='remove';
    Alert.alert(remove?'Permanently delete this league?':action==='archive'?'Archive this league?':'Restore this league?',
      remove?'Only a league with no dependent records can be deleted.':league.name,[
        {text:'Cancel',style:'cancel'},
        {text:remove?'Delete':action==='archive'?'Archive':'Restore',style:remove?'destructive':'default',onPress:async()=>{
          const table=supabase.from('leagues');
          const request=remove?table.delete():table.update({archived_at:action==='archive'?new Date().toISOString():null});
          const {data,error}=await request.eq('id',league.id).select('id').maybeSingle();
          if (error || !data) return Alert.alert('Could not change league',error?.message||'Access has changed or this league is unavailable.');
          await recordAuditLog(action+'_league','league',league.id,league.name);
          await fetchLeagueCatalog();
        }},
      ]);
  }

  async function handleCreateLeague() {
    if(isGuest||!session?.user?.id||savingLeague)return;
    if(!isGlobalAdmin&&!ownGrants.some(g=>g.permission==='manage_standings'&&(g.scope_type==='global'||(g.scope_type==='region'&&g.scope_value===leagueRegionDraft))))return Alert.alert('Permission denied','Choose an administrative region within your standings grant.');
    const name = leagueNameDraft.trim();
    if (name.length < 2 || name.length > 80) return Alert.alert('Invalid league name', 'Enter between 2 and 80 characters.');
    if (leagueCatalog.some(l => l.name.toLowerCase() === name.toLowerCase())) return Alert.alert('League already exists', 'Choose the existing league.');
    const revision = authIdentity.current.revision;
    setSavingLeague(true);
    try {
      const { data, error } = await supabase.from('leagues').insert({
        name, standings_group: leagueGroupDraft, region: leagueRegionDraft || null,
        in_standings: leagueStandingsDraft, created_by: session.user.id,
      }).select('id,name,standings_group,region,in_standings,fixture_timezone,archived_at').single();
      if (authIdentity.current.revision !== revision) return;
      if (error || !data) return Alert.alert('Could not create league', error?.message || 'Please try again.');
      await recordAuditLog('create_league', 'league', data.id, data.name);
      await fetchLeagueCatalog();
      if (authIdentity.current.revision !== revision) return;
      setLeagueNameDraft('');
      setCreatingLeague(false);
      if (data.in_standings) {
        setSelectedStandingsRegion(data.standings_group);
        setSelectedStandingsLeague(data.name);
      }
      Alert.alert('League created', name + ' is now available in fixture selection.');
    } catch (error) {
      if (authIdentity.current.revision === revision) Alert.alert('Could not create league', error?.message || 'Please try again.');
    } finally {
      setSavingLeague(false);
    }
  }

  async function readList(key, query, storeRows) {
    const current=beginRead(key);
    setListRead(previous=>previous[key]==='ready'?previous:{...previous,[key]:'loading'});
    try {
      const {data,error}=await query();
      if(!current())return;
      storeRows(error?[]:data||[]);
      setListRead(previous=>({...previous,[key]:error?'error':'ready'}));
      return !error;
    } catch {
      if(!current())return;
      storeRows([]);
      setListRead(previous=>({...previous,[key]:'error'}));
      return false;
    }
  }

  async function fetchLeagueStandings({ includeCatalog = true } = {}) {
    const [rows,catalog]=await Promise.all([
      readList('standings',()=>supabase.from('league_standings')
        .select('id,region_group,league_name,team_name,played,league_points,season_year,updated_at')
        .order('league_points',{ascending:false}).order('played',{ascending:true}),setStandingsRows),
      includeCatalog?fetchLeagueCatalog():null,
    ]);
    return rows!==false&&catalog!==false;
  }

  function grantScopeLabel(grant){
    const {scope_type:type,scope_value:value}=grant;
    if(type==='global')return 'All scopes';
    if(type==='club')return clubs.find(club=>club.id===value)?.name||'Club unavailable';
    if(type==='league')return leagueCatalog.find(league=>league.id===value)?.name||'League unavailable';
    return value||'Region unavailable';
  }

  async function fetchAdminGrants(){
    if(!authIdentity.current.userId)return;
    const current=beginRead('grants');
    const {data,error}=await supabase.from('admin_grants').select('id,user_id,permission,scope_type,scope_value,granted_at,revoked_at').is('revoked_at',null);
    if(current())setAdminGrants(error?[]:data||[]);
    return !error;
  }
  async function saveAdminGrant(){
    if(!isGlobalAdmin||!session?.user?.id||!selectedAdminUser||grantWriteBusy.current)return;
    const option=GRANT_OPTIONS.find(p=>p.id===grantPermission);
    if(!option?.scopes.includes(grantScope)||(grantScope!=='global'&&!grantValue))return Alert.alert('Choose scope','Select a valid scope.');
    if(adminGrants.some(g=>g.user_id===selectedAdminUser.id&&g.permission===grantPermission&&g.scope_type===grantScope&&(g.scope_value||'')===(grantScope==='global'?'':grantValue)))return Alert.alert('Already granted','This permission already exists.');
    const revision=authIdentity.current.revision;
    grantWriteBusy.current=true;
    setSavingGrant(true);
    try{
      const {data,error}=await supabase.from('admin_grants').insert({user_id:selectedAdminUser.id,permission:grantPermission,scope_type:grantScope,scope_value:grantScope==='global'?null:grantValue,granted_by:session.user.id}).select('id').single();
      if(authIdentity.current.revision!==revision)return;
      if(error||!data){
        await fetchAdminGrants();
        return Alert.alert(error?.code==='23505'?'Permission already granted':'Could not grant',
          'Check the current permissions and scope before retrying.');
      }
      await fetchAdminGrants();
      Alert.alert('Granted','The member should refresh or sign in again.');
    }catch(error){if(authIdentity.current.revision===revision)Alert.alert('Could not grant',error.message);}finally{grantWriteBusy.current=false;setSavingGrant(false);}
  }
  function revokeAdminGrant(g){
    if(!isGlobalAdmin||!session?.user?.id||grantWriteBusy.current)return;
    const revision=authIdentity.current.revision;
    Alert.alert('Revoke permission?','Other permissions remain.',[{text:'Cancel',style:'cancel'},{text:'Revoke',style:'destructive',onPress:async()=>{
      if(authIdentity.current.revision!==revision||grantWriteBusy.current)return;
      grantWriteBusy.current=true;
      setSavingGrant(true);
      try{
        const {data,error}=await supabase.from('admin_grants').update({revoked_at:new Date().toISOString()}).eq('id',g.id).is('revoked_at',null).select('id').maybeSingle();
        if(authIdentity.current.revision!==revision)return;
        await fetchAdminGrants();
        if(error||!data)return Alert.alert('Revocation unconfirmed','Check the refreshed permissions before retrying.');
        if(authIdentity.current.revision===revision)Alert.alert('Permission revoked',grantScopeLabel(g));
      }catch(error){if(authIdentity.current.revision===revision)Alert.alert('Could not revoke',error.message);}finally{grantWriteBusy.current=false;setSavingGrant(false);}
    }}]);
  }
  async function fetchAdminSuggestions(tab = 'open', page = 0) {
    if (!session?.user?.id || isGuest || !isGlobalAdmin) return;
    const revision = authIdentity.current.revision;
    const request = ++suggestionRequest.current;
    setSuggestionTab(tab);
    setSuggestionPage(page);
    setSuggestionLoading(true);
    setSuggestionLoadError('');
    setAdminSuggestions([]);
    setSuggestionCount(0);
    try {
      const start = page * suggestionPageSize;
      const { data, error, count } = await supabase
        .from('app_suggestions')
        .select('id,sender_name,message,created_at,status,dismissed_at,dismissed_by', { count: 'exact' })
        .eq('status', tab)
        .order(tab === 'dismissed' ? 'dismissed_at' : 'created_at', { ascending: false, nullsFirst: false })
        .order('id', { ascending: false })
        .range(start, start + suggestionPageSize - 1);
      if (authIdentity.current.revision !== revision || suggestionRequest.current !== request) return;
      if (error) {
        setSuggestionLoadError('Could not load suggestions. Please try Refresh.');
        return;
      }
      setAdminSuggestions(data || []);
      setSuggestionCount(count ?? (data || []).length);
    } catch (_error) {
      if (authIdentity.current.revision === revision && suggestionRequest.current === request) {
        setSuggestionLoadError('Could not load suggestions. Please try Refresh.');
      }
    } finally {
      if (authIdentity.current.revision === revision && suggestionRequest.current === request) setSuggestionLoading(false);
    }
  }

  function confirmDismissSuggestion(suggestion) {
    if (!session?.user?.id || isGuest || !isGlobalAdmin || suggestionWrite.current || suggestion.status !== 'open') return;
    const actorId = session.user.id;
    const revision = authIdentity.current.revision;
    Alert.alert(
      'Dismiss suggestion?',
      'This moves the suggestion to Dismissed. Its original message and sender details are retained in the database.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Dismiss', onPress: async () => {
          if (authIdentity.current.revision !== revision || suggestionWrite.current) return;
          suggestionWrite.current = true;
          setDismissingSuggestion(suggestion.id);
          try {
            const { data, error } = await supabase
              .from('app_suggestions')
              .update({ status: 'dismissed', dismissed_at: new Date().toISOString(), dismissed_by: actorId })
              .eq('id', suggestion.id)
              .eq('status', 'open')
              .select('id')
              .maybeSingle();
            if (authIdentity.current.revision !== revision) return;
            if (error || !data) {
              Alert.alert('Could not dismiss suggestion', error?.message || 'It may already have been dismissed. Refresh the suggestions and try again.');
              await fetchAdminSuggestions('open', 0);
              return;
            }
            await recordAuditLog('dismiss_suggestion', 'app_suggestion', suggestion.id, 'Moved to Dismissed');
            if (authIdentity.current.revision !== revision) return;
            await fetchAdminSuggestions('open', 0);
          } catch (error) {
            if (authIdentity.current.revision === revision) Alert.alert('Could not dismiss suggestion', error?.message || 'Please try again.');
          } finally {
            suggestionWrite.current = false;
            if (authIdentity.current.revision === revision) setDismissingSuggestion(null);
          }
        }},
      ]
    );
  }

  // ---- News & Notices ----
  function fetchNews() {
    return readList('news',()=>supabase.from('news_posts')
      .select('id,author_id,category,title,body,created_at,audience_type')
      .order('created_at',{ascending:false}).limit(50),setNewsPosts);
  }

  async function handlePostNews() {
    if(!session?.user?.id||!canPostNews||isGuest||newsWriteBusy.current)return;
    if(!newsTitle.trim()||!newsBody.trim())return Alert.alert('Missing details','Please add a headline and some text.');
    if(['users','clubs','roles'].includes(newsAudience)&&!newsTargets.length)return Alert.alert('Select audience','Select at least one recipient or group.');
    if(newsTargets.length>200)return Alert.alert('Too many recipients','Select no more than 200 users or clubs per notice.');
    const revision=authIdentity.current.revision;
    const push=newsPushAll&&(isGlobalAdmin||hasGrant('send_notifications'));
    newsWriteBusy.current=true;
    setPostingNews(true);
    try{
      const {data,error}=await supabase.from('news_posts').insert({
        author_id:session.user.id,category:newsCategory,title:newsTitle.trim(),body:newsBody.trim(),
        audience_type:newsAudience,
        audience_user_ids:newsAudience==='users'?newsTargets:[],
        audience_club_ids:newsAudience==='clubs'?newsTargets:[],
        audience_roles:newsAudience==='roles'?newsTargets:[],
      }).select('id').single();
      if(authIdentity.current.revision!==revision)return;
      if(error||!data)return Alert.alert('Could not post',error?.message||'Please try again.');
      await recordAuditLog('post_news','news_post',data.id,'Audience: '+newsAudience);
      if(authIdentity.current.revision!==revision)return;
      let pushError=false;
      if(push){
        const result=await requestServerPush({kind:'news',news_id:data.id});
        pushError=!result.ok||result.partial;
      }
      if(authIdentity.current.revision!==revision)return;
      setNewsTitle('');setNewsBody('');setNewsCategory('General');setNewsPushAll(false);setNewsAudience('public');setNewsTargets([]);
      await fetchNews();
      if(pushError)Alert.alert('News published','The notice is published, but the push request failed. Do not repost the notice just to retry.');
    }catch(error){
      if(authIdentity.current.revision===revision)Alert.alert('News request failed',error?.message||'Refresh the feed before trying again.');
    }finally{newsWriteBusy.current=false;setPostingNews(false);}
  }

  function handleDeleteNews(post) {
    confirmDelete('news item', async () => {
      const { error } = await supabase.from('news_posts').delete().eq('id', post.id);
      if (error) {
        Alert.alert('Could not delete', error.message);
        return;
      }
      await recordAuditLog('delete_news', 'news_post', post.id, post.title);
      await fetchNews();
    });
  }

  // ---- Individual match follows (private to the signed-in user) ----
  async function fetchMatchFollows(uid){
    if(!uid||authIdentity.current.userId!==uid)return;
    const rev=authIdentity.current.revision, request=++matchFollowRequest.current;
    const {data,error}=await supabase.from('match_follows').select('event_id,notify_results').eq('user_id',uid);
    if(authIdentity.current.revision!==rev||request!==matchFollowRequest.current)return;
    if(error){setMatchFollowsLoaded(false);return;}
    setMatchFollows(data||[]);setMatchFollowsLoaded(true);
  }
  async function saveMatchFollow(match, action, notify=false){
    const uid=session?.user?.id;
    if(!uid||isGuest||match?.event_type!=='match'||matchFollowBusy.current)return;
    const rev=authIdentity.current.revision;
    matchFollowBusy.current=true;setSavingMatchFollow(true);
    try{
      let result;
      if(action==='follow')result=await supabase.from('match_follows').insert({user_id:uid,event_id:match.id,notify_results:notify}).select('event_id,notify_results').single();
      else if(action==='preference')result=await supabase.from('match_follows').update({notify_results:notify}).eq('user_id',uid).eq('event_id',match.id).select('event_id,notify_results').maybeSingle();
      else result=await supabase.from('match_follows').delete().eq('user_id',uid).eq('event_id',match.id).select('event_id').maybeSingle();
      if(authIdentity.current.revision!==rev)return;
      if(result.error||!result.data){
        await fetchMatchFollows(uid);
        if(authIdentity.current.revision===rev)Alert.alert('Could not save match follow',result.error?.message||'Please refresh and try again.');
        return;
      }
      matchFollowRequest.current+=1;
      setMatchFollows(prev=>action==='unfollow'?prev.filter(f=>f.event_id!==match.id):[...prev.filter(f=>f.event_id!==match.id),result.data]);
      if(action!=='unfollow'&&notify){
        const token=await registerForPushNotificationsAsync(uid);
        if(!token&&authIdentity.current.revision===rev)Alert.alert('Result alerts enabled','Your preference is saved. Push notifications require a compatible app build and notification permission on this device.');
      }
    }catch(error){if(authIdentity.current.revision===rev)Alert.alert('Could not save match follow',error?.message||'Please try again.');}
    finally{matchFollowBusy.current=false;setSavingMatchFollow(false);}
  }
  function chooseMatchFollow(match){
    const uid=session?.user?.id,rev=authIdentity.current.revision;
    if(!matchFollowsLoaded){fetchMatchFollows(uid);return Alert.alert('Refreshing follows','Please try again once your subscriptions have loaded.');}
    const choose=(notify)=>{if(authIdentity.current.userId===uid&&authIdentity.current.revision===rev)saveMatchFollow(match,'follow',notify);};
    Alert.alert('Follow this match?','Add this fixture to your personalised dashboard and Following filter. Choose whether to receive a result alert.',[
      {text:'Cancel',style:'cancel'},
      {text:'Follow only',onPress:()=>choose(false)},
      {text:'Follow + result alerts',onPress:()=>choose(true)},
    ]);
  }
  /** @param {string} eventId @param {() => boolean} [current] */
  async function openMatchById(eventId, current = () => true){
    const rev=authIdentity.current.revision;
    const {data,error}=await supabase.from('club_events').select('*').eq('id',eventId).eq('event_type','match').maybeSingle();
    if(!current()||authIdentity.current.revision!==rev||error||!data)return false;
    setClubEvents(prev=>[...prev.filter(e=>e.id!==data.id),data]);
    setActiveSection('hub');setCreatingFixtureInHub(false);openMatchDetail(data);
    return true;
  }
  // ---- Following clubs ----
  async function fetchFollowedClubs(uid) {
    if (!uid) return;
    const revision=authIdentity.current.revision;
    const { data } = await supabase.from('club_follows').select('club_id').eq('user_id', uid);
    if (authIdentity.current.userId === uid && authIdentity.current.revision===revision && data) setFollowedClubIds(data.map((f) => f.club_id));
  }

  async function toggleFollowClub(clubId) {
    if (!session?.user?.id) return;
    if (followedClubIds.includes(clubId)) {
      const { error } = await supabase
        .from('club_follows')
        .delete()
        .eq('user_id', session.user.id)
        .eq('club_id', clubId);
      if (error) {
        Alert.alert('Could not unfollow', error.message);
        return;
      }
      setFollowedClubIds((prev) => prev.filter((id) => id !== clubId));
    } else {
      const { error } = await supabase
        .from('club_follows')
        .insert({ user_id: session.user.id, club_id: clubId });
      if (error && error.code !== '23505') {
        Alert.alert('Could not follow', error.message);
        return;
      }
      setFollowedClubIds((prev) => [...new Set([...prev, clubId])]);
    }
  }

  // ---- Match reminders (scheduled on the phone, no server needed) ----
  function toggleMatchReminders(val) {
    setMatchRemindersOn(val);
    AsyncStorage.setItem('sth.matchReminders', val ? 'on' : 'off').catch(() => {});
  }

  async function fetchChampionshipReminders() {
    const revision = authIdentity.current.revision;
    if (!authIdentity.current.userId) {
      setChampionshipReminderMeetings([]);
      return;
    }
    const {data:follows} = await supabase.from('championship_follows').select('edition_id').eq('notify',true);
    if (authIdentity.current.revision!==revision) return;
    if (!follows?.length) { setChampionshipReminderMeetings([]); return; }
    const {data:meetings} = await supabase.from('championship_meetings')
      .select('event_id,edition_id,championship_editions!inner(status)').eq('status','scheduled').eq('championship_editions.status','published')
      .in('edition_id',follows.map(f=>f.edition_id));
    if (authIdentity.current.revision===revision) setChampionshipReminderMeetings(meetings || []);
  }

  async function syncMatchReminders(isCurrent) {
    try {
      if (Platform.OS === 'web' || !isCurrent()) return;
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      for (const n of scheduled) {
        if (!isCurrent()) return;
        if (String(n.identifier).startsWith(REMINDER_PREFIX)) {
          await Notifications.cancelScheduledNotificationAsync(n.identifier);
        }
      }
      if (!matchRemindersOn || !session?.user?.id) return;
      const perms = await Notifications.getPermissionsAsync();
      if (!perms.granted) return;

      const now = Date.now();
      const reminders = new Map(championshipReminderMeetings.map(m=>[m.event_id,m.edition_id]));
      for (const a of eventAvailability) {
        if (a.user_id===session.user.id && a.status==='going' && !reminders.has(a.event_id)) reminders.set(a.event_id,null);
      }
      for (const [eventId,championshipId] of reminders) {
        const ev = clubEvents.find((e) => e.id === eventId);
        if (!ev?.event_timestamp) continue;
        for (const slot of reminderSlots(ev.event_timestamp,now)) {
          if (!isCurrent()) return;
          await Notifications.scheduleNotificationAsync({
            identifier: `${REMINDER_PREFIX}${ev.id}:${slot.tag}`,
            content: {
              title: ev.event_type === 'training' ? 'Training reminder' : 'Fixture reminder',
              body: `${ev.title} ${slot.text}${ev.venue ? ` • ${ev.venue}` : ''}`,
              data: championshipId ? {championshipId} : {eventId:ev.id},
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: new Date(slot.when),
            },
          });
        }
      }
    } catch (_err) {}
  }

  async function fetchAdminReports() {
    const revision = authIdentity.current.revision;
    const {data}=await supabase.rpc('case_feed');
    if(authIdentity.current.revision===revision)setAdminReports(data||[]);
  }

  async function fetchAdminAuditLogs() {
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (data) setAdminAuditLogs(data);
  }

  function fetchMarketplaceListings() {
    return readList('marketplace',()=>supabase.from('marketplace_listings')
      .select('*').order('created_at',{ascending:false}),setListings);
  }

  // Creates the member's profile from the details they gave at sign-up.
  // Works whether or not the project requires email confirmation.
  async function createProfileFromSignup(userId) {
    if (creatingProfileRef.current) return null;
    creatingProfileRef.current = true;
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user || user.id !== userId) return null;
      const meta = user.user_metadata || {};
      const allowed = ['spectator', 'rider', 'volunteer'];
      const picked = (Array.isArray(meta.roles) ? meta.roles : []).filter((r) => allowed.includes(r));
      const roles = picked.length > 0 ? picked : ['spectator'];
      const clubIds = (Array.isArray(meta.club_ids) ? meta.club_ids : []).filter(
        (c) => typeof c === 'string'
      );
      const { data: created, error } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          full_name: String(meta.full_name || '').trim() || 'Member',
          email: String(user.email || '').toLowerCase(),
          home_club_id: clubIds[0] || null,
          base_roles: roles,
        })
        .select('*')
        .maybeSingle();
      if (error || !created) return null;
      if (clubIds.length > 0) {
        await supabase.from('user_roles').insert(
          clubIds.map((cId) => ({ user_id: userId, club_id: cId, roles, status: 'pending' }))
        );
      }
      return created;
    } catch (_err) {
      return null;
    } finally {
      creatingProfileRef.current = false;
    }
  }

  async function fetchUserProfile(userId) {
    if (authIdentity.current.userId !== userId) return;
    const current=beginRead('identity');
    const result=await supabase.from('profiles').select('*').eq('id',userId).maybeSingle();
    if(!current())return;
    let profile=result.data;
    if(!result.error&&!profile)profile=await createProfileFromSignup(userId);
    if(!current())return;
    setUserProfile(profile||null);
    if(profile)setEditFullName(profile.full_name||'');
    const roles=await supabase.from('user_roles').select('id, club_id, roles, status, membership_revision').eq('user_id',userId);
    if(!current())return;
    setUserClubMemberships(roles.error?[]:roles.data||[]);
    const grants=await fetchAdminGrants();
    return !result.error&&!roles.error&&grants!==false;
  }

  const eventReadSequence=useRef(0);
  async function fetchClubEventsAndAvailability() {
    const request=++eventReadSequence.current;
    const { revision, userId } = authIdentity.current;
    const [events, availability, announcements, dismissals] = await Promise.all([
      supabase.from('club_events').select('*').order('event_timestamp', { ascending: true, nullsFirst: false }),
      userId ? supabase.from('event_availability').select('event_id,user_id,status') : null,
      userId ? supabase.from('club_announcements').select('*').order('created_at', { ascending: false }) : null,
      userId ? supabase.from('club_announcement_dismissals').select('announcement_id').eq('user_id', userId) : null,
    ]);

    if (authIdentity.current.revision !== revision || request!==eventReadSequence.current) return;
    if (events.data) setClubEvents(current=>{
      const known=new Map(current.map(row=>[row.id,row]));
      return events.data.map(row=>{
        const previous=known.get(row.id);
        return previous&&(previous.score_revision>row.score_revision||previous.fixture_revision>row.fixture_revision)?previous:row;
      });
    });
    if (availability?.data) setEventAvailability(availability.data);
    if (announcements?.data) setClubAnnouncements(announcements.data);
    if (dismissals?.data) setDismissedAnnouncementIds(dismissals.data.map(row => row.announcement_id));
    return ![events,availability,announcements,dismissals].some(result=>result?.error);
  }

  function showPermissionWarning({ title, reason, actionLabel, onAction }) {
    const buttons = [{ text: 'Close', style: 'cancel' }];
    if (actionLabel && onAction) buttons.push({ text: actionLabel, onPress: onAction });
    Alert.alert(title, reason, buttons);
  }

  // --- ROLE & PERMISSION CHECKS ---
  const isGlobalAdmin=adult&&((userProfile?.base_roles||[]).includes('admin')||userClubMemberships.some(m=>m.status==='approved'&&(m.roles||[]).includes('admin')));
  const ownGrants=(adult?adminGrants:[]).filter(g=>g.permission!=='manage_regulations'&&g.user_id===session?.user?.id&&!g.revoked_at);
  function hasGrant(permission,clubId=null,leagueName=null){
    if(isGlobalAdmin)return true;
    const club=clubs.find(c=>c.id===clubId);
    const league=leagueCatalog.find(l=>l.name===leagueName);
    return ownGrants.some(g=>g.permission===permission&&(g.scope_type==='global'||(g.scope_type==='club'&&!!clubId&&g.scope_value===clubId)||(g.scope_type==='league'&&!!league&&g.scope_value===league.id)||(g.scope_type==='region'&&!!g.scope_value&&(g.scope_value===club?.region||g.scope_value===league?.region))));
  }
  const canModerate=access.safeguarding||hasGrant('moderate_content')||userClubMemberships.some(m=>m.status==='approved'&&m.roles?.includes('club_secretary'));
  const canPostNews=hasGrant('post_news');
  const canManageFeatured=!isGuest&&!!activeUserId&&hasGrant('manage_featured_content');
  const canManageSelectedStandings=!!selectedStandingsLeague&&hasGrant('manage_standings',null,selectedStandingsLeague);
  function isApprovedMemberOfClub(clubId) {
    if (isGlobalAdmin) return true;
    return userClubMemberships.some((m) => m.club_id === clubId && m.status === 'approved');
  }

  function canManageClub(clubId) {
    if (isGlobalAdmin) return true;
    return userClubMemberships.some(
      (m) =>
        m.club_id === clubId &&
        m.status === 'approved' &&
        ((m.roles || []).includes('club_secretary') || (m.roles || []).includes('manager'))
    );
  }

  function canReadClubAttendance(id){
    return adult&&userClubMemberships.some(row=>row.club_id===id&&row.status==='approved'&&
      row.roles?.some(role=>role==='club_secretary'||role==='manager'));
  }
  function canOpenClubAdmin(id){return canManageClub(id)||['manage_members','manage_clubs','send_notifications','manage_fixtures'].some(p=>hasGrant(p,id));}
  function canManageMemberships(id){return canManageClub(id)||hasGrant('manage_members',id);}
  function canSendClubNotifications(id){return canManageClub(id)||hasGrant('send_notifications',id);}
  function canScheduleForClub(id,league=null){return (!!id&&canManageClub(id))||hasGrant('manage_fixtures',id,league);}
  function canDeleteAnnouncement(ann) {
    if (isGuest || !session?.user?.id || !ann) return false;
    if (ann.author_id === session.user.id) return true;
    if (isGlobalAdmin) return true;
    return canManageClub(ann.club_id)||hasGrant('send_notifications',ann.club_id);
  }

  function canEditFixtureDetails(matchObj) {
    if (!session?.user?.id || isGuest || !matchObj) return false;
    return canScheduleForClub(matchObj.club_id,matchObj.competition);
  }

  function beginEditFixture(match) {
    if (!canEditFixtureDetails(match)) return;
    fixtureEditBase.current=captureMatchRevisions(match);
    if (!fixtureEditBase.current) return Alert.alert('Fixture editing unavailable','Reconnect to the candidate test database.');
    if (groupedMeetingIds.has(match.id)) return Alert.alert('Championship schedule', 'Email '+SUPPORT_EMAIL+' to change this meeting.');
    const host=clubs.find(c=>c.id===match.club_id);
    const competition=leagueCatalog.find(l=>l.name===match.competition);
    const zone=defaultFixtureZone(host,competition,match.event_timezone)||clock.zone;
    setFixtureTimingEdited(false);
    const wall=wallFromInstant(match.event_timestamp,zone);
    const stamp=wall?.toISOString() || '';
    setFixtureDay(stamp.slice(0,10));
    setFixtureTime(stamp.slice(11,16));
    setFixtureZoneOverride(match.event_timezone || '');
    setFixtureFold(wall&&match.event_timezone?String(Math.trunc(new Date(match.event_timestamp).getTime()/60000)*60000):'');
    setEditingMatchReport(false);
    setNewEventType(match.event_type);
    setNewEventTitle(match.title || '');
    setSelectedCompetition(match.competition || SORTED_COMPETITIONS[0]);
    setCustomCompetition('');
    setFixtureClubIds([...new Set([...(match.club_id ? [match.club_id] : []), ...(match.participating_club_ids || [])])]);
    setFixtureScoreMode(match.score_mode || 'team');
    setNewEventVenue(match.venue || '');
    setSelectedVenueCoords(match.venue_lat != null && match.venue_lng != null ? { lat: match.venue_lat, lng: match.venue_lng } : null);
    setVenueSearchResults([]);
    setShowDatePicker(false);
    setShowTimePicker(false);
    setEditingFixtureDetails(match.id);
  }

  function canEditMatchOrLiveScore(m){return !!session?.user?.id&&!isGuest&&!!m&&(canEditFixtureDetails(m)||(m.scorekeeper_ids||[]).includes(session.user.id));}
  function canDelegateScorekeeper(m){return canEditFixtureDetails(m);}
  function canDeleteMatch(m){return !!session?.user?.id&&!isGuest&&!!m&&!m.is_live&&!matchHasScore(m)&&!m.match_report&&!m.scoresheet_urls?.length&&(hasGrant('manage_fixtures',m.club_id,m.competition)||(m.created_by===session.user.id&&!!m.club_id&&canManageClub(m.club_id)));}
  const canCreateAnyFixture=!isGuest&&!!session?.user?.id&&(isGlobalAdmin||ownGrants.some(g=>g.permission==='manage_fixtures')||userClubMemberships.some(m=>m.status==='approved'&&(m.roles||[]).some(r=>r==='club_secretary'||r==='manager')));
  function isClubSecretary(clubId) {
    if (isGlobalAdmin) return true;
    return userClubMemberships.some(
      (m) =>
        m.club_id === clubId &&
        m.status === 'approved' &&
        (m.roles || []).includes('club_secretary')
    );
  }

  function canAccessChannel(channel) {
    if (channel.scope !== 'club') return true;
    return isApprovedMemberOfClub(channel.club_id);
  }

  function getClubLeaders(clubId, role) {
    return publicClubLeaders
      .filter(leader => leader.club_id === clubId && leader.roles.includes(role))
      .map(leader => leader.full_name)
      .filter(Boolean);
  }

  function eventInvolvesClub(ev, clubId) {
    if (ev.club_id === clubId) return true;
    return (ev.participating_club_ids || []).includes(clubId);
  }

  function getParticipatingClubs(ev){
    const ids=[...new Set([...(ev.club_id?[ev.club_id]:[]),...(ev.participating_club_ids||[])])];
    return ids.map(id=>clubs.find(c=>c.id===id)).filter(Boolean);
  }
  function getParticipatingClubNames(ev){return getParticipatingClubs(ev).map(c=>c.name);}
  function clubLogoUrl(clubId){
    const path=clubLogoPaths[clubId];
    if(!path||!path.startsWith(clubId+'/'))return null;
    return supabase.storage.from('club-logos').getPublicUrl(path).data?.publicUrl||null;
  }
  function getParticipatingClubLogos(ev){return getParticipatingClubs(ev).map(c=>clubLogoUrl(c.id));}
  function standingClubId(row){
    if(row.club_id)return row.club_id;
    const exact=clubs.filter(c=>c.name.trim().toLowerCase()===(row.team_name||'').trim().toLowerCase());
    return exact.length===1?exact[0].id:null;
  }
  function confirmClubLogo(club,remove=false){
    if(!isGlobalAdmin||isGuest||!activeUserId||logoBusyRef.current)return;
    Alert.alert(remove?'Remove club logo?':'Publish club logo?',remove?'The club will use initials until another logo is uploaded.':'Only upload approved club artwork that you have permission to publish. Use a PNG, JPEG or WebP under 512 KB. The image will be public.',[
      {text:'Cancel',style:'cancel'},
      {text:remove?'Remove':'Choose image',style:remove?'destructive':'default',onPress:()=>saveClubLogo(club,remove)},
    ]);
  }
  async function saveClubLogo(club,remove){
    if(!isGlobalAdmin||isGuest||!activeUserId||logoBusyRef.current||authIdentity.current.userId!==activeUserId)return;
    logoBusyRef.current=true;setLogoBusy(true);
    const revision=authIdentity.current.revision;
    const sameIdentity=()=>authIdentity.current.revision===revision;
    let oldPath=null;
    try{
      const current=await supabase.from('club_logos').select('object_path').eq('club_id',club.id).maybeSingle();
      if(current.error)throw current.error;
      if(!sameIdentity())return;
      oldPath=current.data?.object_path||null;
      let nextPath=null;
      if(remove){
        if(!oldPath){Alert.alert('No logo','This club has no published logo.');return;}
        const deleted=await supabase.from('club_logos').delete().eq('club_id',club.id).eq('object_path',oldPath).select('club_id').maybeSingle();
        if(deleted.error||!deleted.data)throw deleted.error||new Error('The logo changed. Refresh and try again.');
      }else{
        const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,quality:1});
        if(!sameIdentity()||result.canceled||!result.assets?.length)return;
        const asset=result.assets[0];
        if(asset.fileSize>524288)throw new Error('Choose a logo smaller than 512 KB.');
        const response=await fetch(asset.uri);const buffer=await response.arrayBuffer();
        if(!sameIdentity())return;
        if(buffer.byteLength<12||buffer.byteLength>524288)throw new Error('Choose a valid logo smaller than 512 KB.');
        const b=new Uint8Array(buffer);
        const png=b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10;
        const jpg=b[0]===255&&b[1]===216&&b[2]===255;
        const webp=b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80;
        if(!png&&!jpg&&!webp)throw new Error('Select a PNG, JPEG or WebP logo.');
        const ext=png?'png':jpg?'jpg':'webp';
        const nonce=Math.random().toString(36).slice(2,10).padEnd(8,'0');
        nextPath=club.id+'/'+Date.now()+'-'+nonce+'.'+ext;
        const uploaded=await supabase.storage.from('club-logos').upload(nextPath,buffer,{contentType:png?'image/png':jpg?'image/jpeg':'image/webp',cacheControl:'300',upsert:false});
        if(uploaded.error)throw uploaded.error;
        if(!sameIdentity())return;
        const write=oldPath?await supabase.from('club_logos').update({object_path:nextPath}).eq('club_id',club.id).eq('object_path',oldPath).select('object_path').maybeSingle():await supabase.from('club_logos').insert({club_id:club.id,object_path:nextPath}).select('object_path').maybeSingle();
        if(write.error||write.data?.object_path!==nextPath)throw write.error||new Error('The logo changed or could not be published. Refresh and try again.');
      }
      if(!sameIdentity())return;
      logoRequest.current+=1;
      setClubLogoPaths(prev=>{const updated={...prev};if(nextPath)updated[club.id]=nextPath;else delete updated[club.id];return updated;});
      let cleanupFailed=false;
      if(oldPath){const cleanup=await supabase.storage.from('club-logos').remove([oldPath]);cleanupFailed=!!cleanup.error;}
      if(sameIdentity())Alert.alert(remove?'Logo removed':'Logo published',cleanupFailed?'The club was updated, but the previous image may need storage cleanup.':'Club badge updated across the Hub.');
    }catch(error){
      if(sameIdentity())Alert.alert('Logo update failed',error?.message||'Please refresh and try again.');
    }finally{logoBusyRef.current=false;setLogoBusy(false);}
  }

  function openManageClubPanel(clubObj) {
    if(!canOpenClubAdmin(clubObj.id))return;
    setClubTask('');
    setClubEventPeriod('upcoming');
    setClubEventSearch('');
    setEditingFixtureDetails(null);
    setManagingClub(clubObj);
    setFixtureClubIds([]);
    resetFixtureTime();
    setEditSecretaryContact(clubObj.secretary_contact || '');
    setAnnTitle('');
    setAnnBody('');
    setAnnTargetRoles(['rider', 'volunteer', 'manager']);
    setNewEventType('training');
    setNewEventTitle('');
    setNewEventVenue('');
    setVenueSearchResults([]);
    setSelectedVenueCoords(null);
    setShowDatePicker(false);
    setShowTimePicker(false);
    fetchClubEventsAndAvailability();
  }

  async function handleSaveSecretaryContact() {
    if (!managingClub||!(isClubSecretary(managingClub.id)||hasGrant('manage_clubs',managingClub.id))) return;
    setSavingContact(true);
    const cleanContact = editSecretaryContact.trim() || null;
    const { data,error } = await supabase
      .from('clubs')
      .update({ secretary_contact: cleanContact })
      .eq('id', managingClub.id).select('id').maybeSingle();

    if (error||!data) Alert.alert('Save failed',error?.message||'Club unavailable or permission denied.');
    else {
      const updatedClub = { ...managingClub, secretary_contact: cleanContact };
      setManagingClub(updatedClub);
      if (viewingClub?.id === managingClub.id) setViewingClub(updatedClub);
      await fetchPublicData();
      Alert.alert('Saved', 'Public Club Secretary contact details updated.');
    }
    setSavingContact(false);
  }

  function toggleAnnouncementTargetRole(roleKey) {
    if (annTargetRoles.includes(roleKey)) {
      if (annTargetRoles.length > 1) setAnnTargetRoles(annTargetRoles.filter((r) => r !== roleKey));
    } else {
      setAnnTargetRoles([...annTargetRoles, roleKey]);
    }
  }

  async function handleSendClubAnnouncement() {
    if (announcementBusy.current || !managingClub || !session?.user || !canSendClubNotifications(managingClub.id)) return;
    if (!annTitle.trim() || !annBody.trim()) {
      Alert.alert('Missing details', 'Please enter both an announcement headline and message.');
      return;
    }

    const clubId = managingClub.id;
    const revision = authIdentity.current.revision;
    announcementBusy.current = true;
    setSendingAnnouncement(true);
    try {
      const { data, error } = await supabase.from('club_announcements').insert({
        club_id: clubId,
        author_id: session.user.id,
        title: annTitle.trim(),
        body: annBody.trim(),
        target_roles: annTargetRoles,
      }).select('id').single();
      if (authIdentity.current.revision !== revision) return;
      if (error || !data) {
        Alert.alert('Could not send announcement', error?.message || 'Check the club announcements before trying again.');
        return;
      }

      setAnnTitle('');
      setAnnBody('');
      const push = await requestServerPush({ kind: 'announcement', club_id: clubId, announcement_id: data.id });
      if (authIdentity.current.revision !== revision) return;
      await fetchClubEventsAndAvailability();
      if (authIdentity.current.revision !== revision) return;
      const status = !push.ok || push.partial
        ? 'Some or all phone alerts could not be submitted. Do not repost just to retry.'
        : push.duplicate ? 'The alert was already processed.'
        : push.simulated ? 'The notice is visible to its audience. Phone alerts are simulated in Phase 3.'
        : push.recipients === 0 ? 'No eligible push tokens were found.'
        : 'Phone alerts were submitted to the notification service.';
      Alert.alert('Announcement published', status);
    } catch {
      if (authIdentity.current.revision === revision) {
        Alert.alert('Announcement request unconfirmed', 'Check the club announcements before trying again.');
      }
    } finally {
      announcementBusy.current = false;
      setSendingAnnouncement(false);
    }
  }

  async function handleDismissAnnouncement(announcementId) {
    if (!session?.user?.id) return;

    // Optimistically hide immediately
    setDismissedAnnouncementIds((prev) => [...new Set([...prev, announcementId])]);

    const { error } = await supabase.from('club_announcement_dismissals').insert({
      announcement_id: announcementId,
      user_id: session.user.id,
    });

    if (error && error.code !== '23505') {
      setDismissedAnnouncementIds((prev) => prev.filter((id) => id !== announcementId));
      Alert.alert('Could not dismiss', error.message);
    }
  }

  function confirmDeleteAnnouncement(ann) {
    if (!canDeleteAnnouncement(ann)) {
      Alert.alert(
        'Permission Denied',
        'Only the author, Club Leaders, or Admins can delete this announcement.'
      );
      return;
    }

    Alert.alert(
      'Delete announcement?',
      `Remove "${ann.title}" for all club members?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete for Everyone',
          style: 'destructive',
          onPress: async () => {
            const revision=authIdentity.current.revision;
            const {data,error}=await supabase.from('club_announcements').delete().eq('id',ann.id).select('id').maybeSingle();
            if(authIdentity.current.revision!==revision)return;
            if(error||!data) {
              await fetchClubEventsAndAvailability();
              return Alert.alert('Removal unconfirmed','Check the refreshed list. The notice may already be gone or your access may have changed.');
            }
            setClubAnnouncements(previous=>previous.filter(item=>item.id!==ann.id));
          },
        },
      ]
    );
  }

  function onChangeNativeDate(event, selectedDate) {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type==='set'&&selectedDate) {
      setFixtureDay(selectedDate.toISOString().slice(0,10));
      setFixtureTimingEdited(true);
      setFixtureFold('');
    }
  }

  function onChangeNativeTime(event, selectedTime) {
    if (Platform.OS === 'android') setShowTimePicker(false);
    if (event.type==='set'&&selectedTime) {
      setFixtureTime(selectedTime.toISOString().slice(11,16));
      setFixtureTimingEdited(true);
      setFixtureFold('');
    }
  }

  function scheduleTime(host,compName,existing) {
    const competition=leagueCatalog.find(l=>l.name===compName);
    const configured=defaultFixtureZone(host,competition,fixtureZoneOverride);
    const zone=configured||clock.zone;
    const candidates=wallCandidates(eventDateTime,zone);
    const instant=candidates.length===1?candidates[0]:candidates.find(candidate=>String(+candidate)===fixtureFold);
    const sameLegacy=existing&&!existing.event_timezone&&!fixtureTimingEdited;
    const sameVerified=existing?.event_timezone===zone&&instant&&
      Math.trunc(new Date(existing.event_timestamp).getTime()/60000)===Math.trunc(+instant/60000);
    return {zone,candidates,instant,keepOriginal:Boolean(sameLegacy||sameVerified),
      needsConfirmation:!configured||Boolean(existing&&!existing.event_timezone&&fixtureTimingEdited&&!fixtureZoneOverride)};
  }

  async function handleCreateEventOrFixture(forcedClubIds = null, forcedType = null) {
    if (!session) return;
    if (!newEventTitle.trim()) {
      Alert.alert('Missing title', 'Please enter a fixture or session title.');
      return;
    }

    const effectiveType = forcedType || newEventType;
    const compName =
      effectiveType === 'match'
        ? customCompetition.trim() || selectedCompetition
        : null;

    const linkedClubs = forcedClubIds !== null ? forcedClubIds : fixtureClubIds;
    const primaryClubId = linkedClubs.length > 0 ? linkedClubs[0] : null;
    const primaryClubObj = primaryClubId ? clubs.find((c) => c.id === primaryClubId) : null;

    const previous=clubEvents.find(e=>e.id===editingFixtureDetails);
    const schedule=scheduleTime(primaryClubObj,compName,previous);
    if (!schedule.keepOriginal&&schedule.needsConfirmation) {
      return Alert.alert('Confirm the track timezone','Choose the host track timezone before saving this start time.');
    }
    if (!schedule.keepOriginal&&!schedule.instant) {
      return Alert.alert('Check the start time',schedule.candidates.length>1
        ? 'Choose which occurrence of this repeated track time to use.'
        : 'Enter a valid date and start time. A clock change can skip some local times.');
    }
    const formattedDateTime=schedule.keepOriginal?previous.event_date:legacyTrackLabel(eventDateTime);
    const timing=schedule.keepOriginal?{}:{
      event_date:formattedDateTime,event_timestamp:schedule.instant.toISOString(),event_timezone:schedule.zone,
    };
    const revision = authIdentity.current.revision;
    if (creatingEvent || fixtureWriteBusy.current) return;
    if (editingFixtureDetails) {
      const current = clubEvents.find(e => e.id === editingFixtureDetails);
      if (!canEditFixtureDetails(current) || !canScheduleForClub(primaryClubId,compName) || (primaryClubId!==current.club_id && !(hasGrant('manage_fixtures',current.club_id,current.competition)&&hasGrant('manage_fixtures',primaryClubId,compName)))) {
        Alert.alert('Permission denied', 'Only an authorised fixture editor may change these details. Club leaders must retain their own host club.');
        return;
      }
      const base=fixtureEditBase.current;
      if (!base || base.event!==current.id || base.expected_fixture!==current.fixture_revision) {
        return Alert.alert('Fixture changed','Your draft is still open. Copy any changes you need, then reopen Edit Fixture to load the latest version.');
      }
      fixtureWriteBusy.current=true;
      setCreatingEvent(true);
      try {
        const training=current.event_type==='training';
        const { data, error } = await boundedMatchRequest(signal=>supabase.from('club_events').update({
          fixture_revision:base.expected_fixture+1,
          ...(!training&&{club_id:primaryClubId,participating_club_ids:linkedClubs,competition:compName}),
          title: newEventTitle.trim(), ...timing,
          venue: newEventVenue.trim(), venue_lat: selectedVenueCoords?.lat ?? null, venue_lng: selectedVenueCoords?.lng ?? null,
        }).eq('id', current.id).eq('event_type', current.event_type).eq('fixture_revision',base.expected_fixture)
          .select('id').maybeSingle().abortSignal(signal));
        if (authIdentity.current.revision !== revision) return;
        if (error || !data) {
          await fetchClubEventsAndAvailability();
          return Alert.alert('Fixture save not confirmed','Your draft is still open. Refresh the fixture before retrying.');
        }
        if(!training)await recordAuditLog('edit_fixture', 'club_event', current.id, 'Updated fixture details');
        if (authIdentity.current.revision !== revision) return;
        setEditingFixtureDetails(null);
        setShowDatePicker(false);
        setShowTimePicker(false);
        await fetchClubEventsAndAvailability();
        Alert.alert(training?'Training updated':'Fixture updated',training?'Existing rider replies were kept.':'Existing scores and reports were kept.');
      } catch (error) {
        if (authIdentity.current.revision === revision) Alert.alert('Could not save fixture', error?.message || 'Please try again.');
      } finally {
        fixtureWriteBusy.current=false;
        setCreatingEvent(false);
      }
      return;
    }
    if (!canScheduleForClub(primaryClubId,compName)) {
      Alert.alert('Host club required', 'Choose a club you manage as the first participating club.');
      return;
    }
    const fields={
        club_id: primaryClubId,
        participating_club_ids: linkedClubs,
        event_type: effectiveType,
        competition: compName,
        title: newEventTitle.trim(),
        ...timing,
        venue: newEventVenue.trim() || primaryClubObj?.track_address || '',
        venue_lat: selectedVenueCoords?.lat || null,
        venue_lng: selectedVenueCoords?.lng || null,
        score_mode: effectiveType === 'match' ? fixtureScoreMode : 'team',
        created_by: session.user.id,
    };
    // Reuse the ID after an uncertain response, even if the draft changed.
    // A confirmed prior insert is shown as saved and edited through the fixture editor.
    if (!fixtureCreateAttempt.current) fixtureCreateAttempt.current=randomUUID();
    const eventId=fixtureCreateAttempt.current;
    fixtureWriteBusy.current=true;
    setCreatingEvent(true);
    try {
      let data,error,recovered=false;
      try {
        ({data,error}=await boundedMatchRequest(signal=>supabase.from('club_events')
          .insert({...fields,id:eventId}).select().single().abortSignal(signal)));
        if(error?.code==='23505'){
          ({data,error}=await boundedMatchRequest(signal=>supabase.from('club_events').select()
            .eq('id',eventId).eq('created_by',session.user.id).single().abortSignal(signal)));
          recovered=Boolean(data&&!error);
        }
      } catch(cause) {error=cause;}
      if(authIdentity.current.revision!==revision)return;

      const createdRow=data;
      if (error||!data) {
        Alert.alert('Fixture save not confirmed','Check the connection and retry this same fixture. Its save reference is kept while this form is open.');
      } else {
        if(effectiveType==='match')await recordAuditLog(
          `create_${effectiveType}`,
          'club_event',
          createdRow?.id,
          `${newEventTitle.trim()} (${formattedDateTime})`
        );

        if(authIdentity.current.revision!==revision)return;
        fixtureCreateAttempt.current=null;
        const isPast = +new Date(createdRow.event_timestamp) < Date.now();
        const seasonYear=trackYear(createdRow) || eventDateTime.getUTCFullYear();
        setNewEventTitle('');
        setNewEventVenue('');
        setVenueSearchResults([]);
        setSelectedVenueCoords(null);
        setCustomCompetition('');
        setFixtureClubIds([]);
        setShowDatePicker(false);
        setShowTimePicker(false);
        setCreatingFixtureInHub(false);
        await fetchClubEventsAndAvailability();
        if(authIdentity.current.revision!==revision)return;

        if(recovered){
          Alert.alert('Earlier fixture confirmed','The fixture was already saved. Open it in the Match Centre to check the details or make further changes.');
        } else if (effectiveType === 'match' && isPast) {
          setMatchCentreTab('past');
          setSelectedArchiveYear(seasonYear);
          Alert.alert(
            'Past Match Added',
            `Added to Past Matches (${seasonYear} Season). Tap the match card to add the final score, match report, or scoresheet photos.`
          );
        } else {
          Alert.alert(
            'Scheduled',
            `${effectiveType === 'training' ? 'Training session' : 'Fixture'} saved for ${formattedDateTime}.`
          );
        }
      }
    } finally {
      fixtureWriteBusy.current=false;
      if(authIdentity.current.revision===revision)setCreatingEvent(false);
    }
  }

  function confirmDeleteMatch(matchObj) {
    if (!canDeleteMatch(matchObj)) {
      Alert.alert(
        'Permission Denied',
        'Only the creator of this fixture, a Regional Admin, or a Global Admin can delete it.'
      );
      return;
    }

    Alert.alert(
      'Delete Fixture?',
      `Are you sure you want to permanently remove "${matchObj.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingMatch(true);
            const { data,error } = await supabase.from('club_events').delete().eq('id', matchObj.id)
              .eq('fixture_revision',matchObj.fixture_revision).eq('score_revision',matchObj.score_revision).select('id').maybeSingle();
            setDeletingMatch(false);
            if (error||!data) {
              Alert.alert('Could not delete', 'The fixture may have changed or now contains a result. Refresh it.');
              return;
            }
            await recordAuditLog('delete_fixture', 'club_event', matchObj.id, matchObj.title);
            setViewingMatchId(null);
            setEditingMatchReport(false);
            await fetchClubEventsAndAvailability();
            Alert.alert('Deleted', 'Fixture removed from the Match Centre.');
          },
        },
      ]
    );
  }

  function openMatchDetail(matchObj) {
    setEditingFixtureDetails(null);
    setViewingMatchId(matchObj.id);
    setScorekeeperSearchInput('');
    setEditingMatchReport(false);
  }

  async function handleAddDelegatedScorekeeper() {
    const activeMatch = clubEvents.find((e) => e.id === viewingMatchId);
    if (!canDelegateScorekeeper(activeMatch)) return;
    const query = scorekeeperSearchInput.trim().toLowerCase();
    if (!query) return;

    const matches = allProfiles.filter(
      (p) => (p.full_name || '').trim().toLowerCase() === query
    );

    if (!matches.length) {
      Alert.alert('User Not Found', `No registered user found matching "${scorekeeperSearchInput.trim()}".`);
      return;
    }

    if (matches.length>1) return Alert.alert('Several members share this name','Confirm a unique account before assigning scoring access.');
    const [matchedProfile]=matches;
    const currentKeepers = activeMatch.scorekeeper_ids || [];
    if (currentKeepers.includes(matchedProfile.id)) {
      Alert.alert('Already Added', `${matchedProfile.full_name} can already edit live scores for this match.`);
      return;
    }

    const updatedKeepers = [...currentKeepers, matchedProfile.id];
    const { data,error } = await supabase
      .from('club_events')
      .update({ scorekeeper_ids: updatedKeepers,fixture_revision:activeMatch.fixture_revision+1 })
      .eq('fixture_revision',activeMatch.fixture_revision).eq('id', activeMatch.id).select('id').maybeSingle();

    if (error || !data) {
      Alert.alert('Could not assign', error?.message || 'This fixture is unavailable or access changed.');
      return;
    }

    await recordAuditLog(
      'assign_scorekeeper',
      'club_event',
      activeMatch.id,
      `Assigned ${matchedProfile.full_name} to ${activeMatch.title}`
    );
    setScorekeeperSearchInput('');
    await fetchClubEventsAndAvailability();
    Alert.alert('Scorekeeper Added', `${matchedProfile.full_name} can now update live scores for this event.`);
  }

  async function handleRemoveDelegatedScorekeeper(userIdToRemove) {
    const activeMatch = clubEvents.find((e) => e.id === viewingMatchId);
    if (!canDelegateScorekeeper(activeMatch)) return;
    const updatedKeepers = (activeMatch.scorekeeper_ids || []).filter((id) => id !== userIdToRemove);
    const { data,error } = await supabase
      .from('club_events')
      .update({ scorekeeper_ids: updatedKeepers,fixture_revision:activeMatch.fixture_revision+1 })
      .eq('fixture_revision',activeMatch.fixture_revision).eq('id', activeMatch.id).select('id').maybeSingle();
    await fetchClubEventsAndAvailability();
    if(error||!data)Alert.alert('Could not remove scorekeeper','The fixture may have changed. Check the updated list and try again.');
  }

  function matchScoreSaved(matchId, data, fields, cleared) {
    if (data.published) requestServerPush({kind:'match_result',event_id:matchId});
    const meeting=championshipIndex.meetings.find(entry=>entry.event_id===matchId);
    if(fields.live&&meeting&&!data.replayed) void pushChampionship(meeting.edition_id,'live');
    void refreshActiveMatch(matchId);
    if(cleared) {
      setEditingMatchReport(false);
      Alert.alert('Server confirmed',data.replayed?'The earlier save was confirmed.':fields.live?'Live score saved.':'Score and report saved.');
    }
  }

  const matchReadSequence=useRef(0);
  async function refreshActiveMatch(id) {
    const revision=authIdentity.current.revision;
    const request=++matchReadSequence.current;
    const current=()=>authIdentity.current.revision===revision&&matchReadSequence.current===request;
    try {
      const {data,error}=await boundedMatchRequest(signal=>supabase.from('club_events').select('*').eq('id',id)
        .maybeSingle().abortSignal(signal));
      if(!current())return null;
      if(error||!data){setMatchConnection(error?'offline':'unavailable');return null;}
      setMatchConnection('connected');
      setClubEvents(rows=>rows.map(row=>row.id===data.id&&
        !(row.score_revision>data.score_revision||row.fixture_revision>data.fixture_revision)?data:row));
      return data;
    }catch{
      if(current())setMatchConnection('offline');
      return null;
    }
  }

  useEffect(()=>{
    if(activeSection!=='hub'||!viewingMatchId)return;
    let inProgress=false;
    const refresh=async()=>{
      if(inProgress||AppState.currentState==='background'||AppState.currentState==='inactive')return;
      inProgress=true;
      try{await refreshActiveMatch(viewingMatchId);}finally{inProgress=false;}
    };
    const initial=setTimeout(()=>{setMatchConnection('checking');void refresh();},0);
    const interval=setInterval(refresh,15000);
    const listener=AppState.addEventListener('change',state=>{if(state==='active')void refresh();});
    return ()=>{matchReadSequence.current+=1;clearTimeout(initial);clearInterval(interval);listener.remove();};
  },[activeSection,viewingMatchId,activeUserId]);


  async function sendAvailabilityNotification(eventObj, specificClubId = null) {
    const targetClubId = specificClubId || eventObj.club_id;
    if (availabilityPushBusy.current || !targetClubId || !canSendClubNotifications(targetClubId)) return;

    const revision = authIdentity.current.revision;
    availabilityPushBusy.current = true;
    try {
      const push = await requestServerPush({
        kind: 'event', event_id: eventObj.id, club_id: targetClubId,
      });
      if (authIdentity.current.revision !== revision) return;
      await fetchClubEventsAndAvailability();
      if (authIdentity.current.revision !== revision) return;

      if (!push.ok || !push.availability_opened) {
        return Alert.alert('Availability request unconfirmed', 'Check the fixture status before trying again.');
      }
      const status = push.duplicate ? 'An alert for this club was already processed recently.'
        : push.simulated ? 'Riders can respond in the app. Phone alerts are simulated in Phase 3.'
        : push.partial ? 'Some or all phone alerts could not be submitted.'
        : push.recipients === 0 ? 'No eligible push tokens were found.'
        : 'Phone alerts were submitted to the notification service.';
      Alert.alert('Availability opened', status);
    } catch {
      if (authIdentity.current.revision === revision) {
        Alert.alert('Availability request unconfirmed', 'Check the fixture status before trying again.');
      }
    } finally {
      availabilityPushBusy.current = false;
    }
  }

  async function setRiderAvailability(eventId, status) {
    const {userId,revision}=authIdentity.current;
    const writeKey=userId+':'+eventId;
    if (!userId || availabilityWrites.current.has(writeKey)) return;
    availabilityWrites.current.add(writeKey);
    setSavingAvailability(ids=>[...ids,eventId]);
    try {
      const {data,error}=await supabase.from('event_availability').upsert(
        {event_id:eventId,user_id:userId,status,updated_at:new Date().toISOString()},
        {onConflict:'event_id,user_id'}
      ).select('event_id,user_id,status').maybeSingle();
      if(authIdentity.current.revision!==revision)return;
      if(error||!data)return Alert.alert('Could not save availability','Refresh the event and check your club membership.');
      setEventAvailability(rows=>[...rows.filter(row=>row.event_id!==eventId||row.user_id!==userId),data]);
      await fetchClubEventsAndAvailability();
    } catch {
      if(authIdentity.current.revision===revision)Alert.alert('Availability unconfirmed','Refresh before retrying.');
    } finally {
      availabilityWrites.current.delete(writeKey);
      if(authIdentity.current.revision===revision)setSavingAvailability(ids=>ids.filter(id=>id!==eventId));
    }
  }

  // --- LEAGUE STANDINGS ADMIN HANDLERS (P & Pts + Season) ---
  function resetStandingDraft(){
    setAddingStandingRow(false);setStandingEditId(null);
    setStTeamName('');setStPlayed('0');setStPoints('0');
  }
  function beginStandingEdit(row){
    if(!session?.user?.id||isGuest||!hasGrant('manage_standings',null,row.league_name)||standingsWriteBusy.current)return;
    setStandingEditId(row.id);setStTeamName(row.team_name||'');
    setStPlayed(String(row.played??0));setStPoints(String(row.league_points??0));setAddingStandingRow(true);
  }
  async function handleSaveStandingRow() {
    if(standingsWriteBusy.current)return;
    if(!canManageSelectedStandings||!session?.user?.id||isGuest)return Alert.alert('Permission denied','Select a league for which you have standings permission.');
    if(!stTeamName.trim())return Alert.alert('Missing team','Please enter a team / club name.');
    const played = Number(stPlayed);
    const points = parseStandingsPoints(stPoints);
    if (!/^\d+$/.test(stPlayed.trim()) || !Number.isInteger(played) || played > 2147483647 || points === null) {
      return Alert.alert('Check numbers', 'Played must be a non-negative whole number. Points may have up to three decimal places.');
    }
    const league=selectedStandingsLeague,season=selectedStandingsSeason;
    if(!activeRegionLeaguesSorted.includes(league))return Alert.alert('Select a league','Select a valid league in this category.');
    const editRow=standingEditId?standingsRows.find(r=>r.id===standingEditId&&r.league_name===league&&r.season_year===season):null;
    if(standingEditId&&!editRow)return Alert.alert('Selection changed','Cancel the edit and reopen the correct row.');
    const revision=authIdentity.current.revision;
    standingsWriteBusy.current=true;setSavingStandings(true);
    try{
      const fields={team_name:stTeamName.trim(),played,league_points:points};
      const result=editRow
        ? await supabase.from('league_standings').update({...fields,updated_at:new Date().toISOString()}).eq('id',editRow.id).eq('league_name',league).eq('season_year',season).select('id').maybeSingle()
        : await supabase.from('league_standings').insert({...fields,season_year:season,region_group:selectedStandingsRegion,league_name:league}).select('id').single();
      if(authIdentity.current.revision!==revision)return;
      if(result.error||!result.data)return Alert.alert('Save failed',result.error?.message||'The row was not saved. Refresh your permissions and try again.');
      await recordAuditLog('update_standings','league_standings',result.data.id,'['+season+'] '+(editRow?'Edited ':'Added ')+fields.team_name+' ('+points+' pts)');
      if(authIdentity.current.revision!==revision)return;
      resetStandingDraft();
      await fetchLeagueStandings({ includeCatalog: false });
      if(authIdentity.current.revision===revision)Alert.alert('Standings saved',fields.team_name+' — '+league+' ('+season+').');
    }catch(error){if(authIdentity.current.revision===revision)Alert.alert('Save failed',error?.message||'Refresh the standings before retrying.');}
    finally{standingsWriteBusy.current=false;setSavingStandings(false);}
  }
  async function adjustStandingRow(rowObj, ptsDelta, playedDelta=0){
    if(!session?.user?.id||isGuest||!hasGrant('manage_standings',null,rowObj.league_name)||standingsWriteBusy.current)return;
    const points = adjustStandingsPoints(rowObj.league_points, ptsDelta);
    const played = Math.max(0, rowObj.played + playedDelta);
    if (points === null || played > 2147483647) return Alert.alert('Check numbers', 'This adjustment exceeds the supported range.');
    const revision=authIdentity.current.revision;
    standingsWriteBusy.current=true;setSavingStandings(true);
    try{
      const {data,error}=await supabase.from('league_standings').update({
        league_points:points,played,updated_at:new Date().toISOString()
      }).eq('id',rowObj.id).eq('played',rowObj.played).eq('league_points',rowObj.league_points).select('id').maybeSingle();
      if(authIdentity.current.revision!==revision)return;
      if(error||!data){Alert.alert('Update failed',error?.message||'The row changed or permission was revoked. Refresh and try again.');await fetchLeagueStandings({ includeCatalog: false });return;}
      await fetchLeagueStandings({ includeCatalog: false });
    }catch(error){if(authIdentity.current.revision===revision)Alert.alert('Update failed',error?.message||'Please refresh.');}
    finally{standingsWriteBusy.current=false;setSavingStandings(false);}
  }
  async function deleteStandingRow(rowId){
    const row=standingsRows.find(r=>r.id===rowId);
    if(!row||!session?.user?.id||isGuest||!hasGrant('manage_standings',null,row.league_name)||standingsWriteBusy.current)return;
    const revision=authIdentity.current.revision;
    Alert.alert('Remove team?','Remove '+row.team_name+' from the '+row.season_year+' '+row.league_name+' standings?',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:async()=>{
      if(authIdentity.current.revision!==revision||standingsWriteBusy.current)return;
      standingsWriteBusy.current=true;setSavingStandings(true);
      try{
        const {data,error}=await supabase.from('league_standings').delete().eq('id',rowId).select('id').maybeSingle();
        if(authIdentity.current.revision!==revision)return;
        if(error||!data)return Alert.alert('Remove failed',error?.message||'The row is unavailable or permission was revoked.');
        resetStandingDraft();await fetchLeagueStandings({ includeCatalog: false });
      }catch(error){if(authIdentity.current.revision===revision)Alert.alert('Remove failed',error?.message||'Please try again.');}
      finally{standingsWriteBusy.current=false;setSavingStandings(false);}
    }}]);
  }

  // --- SETTINGS, SUGGESTIONS & SUPPORT ---
  async function correctDisplayName() {
    const {error}=await supabase.rpc('correct_profile_name',{
      p_profile:selectedAdminUser.id,p_name:correctedName,p_reason:nameCorrectionReason,
    });
    if (error) return Alert.alert('Could not correct the name',error.message);
    setSelectedAdminUser(current=>current?.id===selectedAdminUser.id ? {...current,full_name:correctedName.trim()} : current);
    setCorrectedName(''); setNameCorrectionReason('');
    await fetchPublicData();
    if (selectedAdminUser.id===session?.user?.id) await fetchUserProfile(selectedAdminUser.id);
  }

  async function handleSaveUserSettings() {
    if (!session?.user || !editFullName.trim()) return;
    setSavingSettings(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: editFullName.trim() })
      .eq('id', session.user.id);
    if (!error) {
      await fetchUserProfile(session.user.id);
      await fetchPublicData();
      Alert.alert('Saved', 'Your account details have been updated.');
    }
    if (error) Alert.alert('Could not change display name',error.message);
    setSavingSettings(false);
  }

  async function toggleNotificationPreference(field, newValue) {
    const { userId, revision } = authIdentity.current;
    if (!userId || userProfile?.id !== userId) return;
    const { data, error } = await supabase.from('profiles')
      .update({ [field]: newValue }).eq('id', userId).select(field).maybeSingle();
    if (authIdentity.current.revision !== revision) return;
    if (error || !data) {
      Alert.alert('Could not save notification preference', 'Please try again.');
      return;
    }
    setUserProfile(profile => profile?.id === userId ? { ...profile, [field]: data[field] } : profile);
    if (data[field]) await registerForPushNotificationsAsync(userId);
  }

  async function handleSubmitSuggestion() {
    if (!suggestionText.trim()) {
      Alert.alert('Empty suggestion', 'Please type your idea or feedback first.');
      return;
    }
    const cleanMsg = suggestionText.trim();
    if (cleanMsg.length > 2000) {
      Alert.alert('Suggestion too long', 'Please keep your suggestion to 2,000 characters or fewer.');
      return;
    }
    setSendingSuggestion(true);
    const senderName = userProfile?.full_name || 'Guest User';
    const senderEmail = userProfile?.email || null;

    const { error } = await supabase.from('app_suggestions').insert({
      user_id: session?.user?.id || null,
      sender_name: senderName,
      sender_email: senderEmail,
      message: cleanMsg,
    });

    setSendingSuggestion(false);
    if (error) {
      Alert.alert('Could not send suggestion', error.message);
      return;
    }

    setSuggestionText('');
    Alert.alert(
      'Suggestion Sent ✓',
      'Thank you! Your suggestion has been logged inside SevenThree Hub for the admin team.',
      [
        { text: 'Done', style: 'cancel' },
        {
          text: 'Also Send via Email',
          onPress: () => {
            void contactSupport(cleanMsg);
          },
        },
      ]
    );
  }

  function handleDonatePress() {
    if (!DONATION_PAGE) return;
    Linking.openURL(DONATION_PAGE).catch(() => {
      Alert.alert('Could not open the donation page', 'Check your connection and try again.');
    });
  }

  async function adminToggleGlobalBaseRole(targetProfile, roleToToggle) {
    const currentBase = targetProfile.base_roles || [];
    let updatedBase = currentBase.includes(roleToToggle)
      ? currentBase.filter((r) => r !== roleToToggle)
      : [...currentBase, roleToToggle];
    if (updatedBase.length === 0) updatedBase = ['spectator'];

    const { error } = await supabase.rpc('set_adult_roles',{target:targetProfile.id,granted:updatedBase});
    if(error)return Alert.alert('Role update refused','Check the account status and your permissions.');

    if (!error) {
      setSelectedAdminUser({ ...targetProfile, base_roles: updatedBase });
      await fetchPublicData();
      if (session && targetProfile.id === session.user.id) await fetchUserProfile(session.user.id);
    }
  }

  async function adminToggleUserClubRole(targetUserId, clubId, roleToToggle) {
    if (!isGlobalAdmin || targetUserId===activeUserId || membershipWriteBusy.current) return;
    const existing=allUserRoles.find(row=>row.user_id===targetUserId&&row.club_id===clubId);
    if (existing?.status==='pending') {
      return Alert.alert('Pending membership request','Review the request in the club before changing the member’s roles.');
    }
    if (existing) {
      const current=existing.roles||[];
      if(current.length===1&&current.includes(roleToToggle))return editClubMembership(existing,'remove');
      return runMembershipAction(existing,'roles',toggleClubRole(current,roleToToggle));
    }
    const revision=authIdentity.current.revision;
    membershipWriteBusy.current=true;
    try {
      const {data,error}=await supabase.from('user_roles').insert({
        user_id:targetUserId,club_id:clubId,roles:[roleToToggle],status:'approved',
      }).select('id').maybeSingle();
      if(authIdentity.current.revision!==revision)return;
      if(error||!data)Alert.alert('Could not assign membership',membershipError(error));
      setMembershipRefresh(value=>value+1);
      await fetchPublicData();
    } finally { membershipWriteBusy.current=false; }
  }

  function resetListingForm() {
    setCreatingListing(false);
    setEditingListing(null);
    setItemTitle('');
    setItemPrice('');
    setItemCondition('Used - Good');
    setItemDescription('');
    setItemContact('');
  }

  function closeListingDetail() {
    listingDetailRequest.current += 1;
    setSelectedListing(null);
    setListingContact(null);
    setListingComments([]);
    setContactDraft('');
    setNewListingComment('');
    setLoadingListingDetail(false);
  }

  function beginEditListing(listing) {
    if (!session?.user?.id || isGuest || listing.seller_id !== session.user.id || listingWriteInProgress.current) return;
    closeListingDetail();
    setEditingListing(listing);
    setItemTitle(listing.title || '');
    setItemPrice(listing.price || '');
    setItemCondition(listing.condition || 'Used - Good');
    setItemDescription(listing.description || '');
    setItemContact('');
    setCreatingListing(true);
  }

  async function handleCreateMarketplaceListing() {
    if (listingWriteInProgress.current) return;
    if (!session?.user?.id || isGuest) {
      Alert.alert('Session Expired', 'Please sign out and sign back in before publishing a listing.');
      return;
    }

    if (!itemTitle.trim() || !itemPrice.trim() || !itemDescription.trim()) {
      Alert.alert('Missing details', 'Please enter an item title, price, and description.');
      return;
    }

    const contact = itemContact.trim();
    if (contact.length > 300) {
      Alert.alert('Contact details too long', 'Please use no more than 300 characters.');
      return;
    }
    const sellerId = session.user.id;
    const authRevision = authIdentity.current.revision;
    const editTarget = editingListing;
    if (editTarget && editTarget.seller_id !== sellerId) return;
    listingWriteInProgress.current = true;
    setPostingListing(true);
    try {
      if (authIdentity.current.revision !== authRevision) return;
      const formattedPrice = /^[0-9]/.test(itemPrice.trim())
        ? `£${itemPrice.trim()}`
        : itemPrice.trim();

      const fields = {
        title: itemTitle.trim(),
        price: formattedPrice,
        condition: itemCondition,
        description: itemDescription.trim(),
      };
      const { data: createdListing, error } = editTarget
        ? await supabase.from('marketplace_listings')
            .update(fields).eq('id', editTarget.id).eq('seller_id', sellerId).select().single()
        : await supabase.from('marketplace_listings')
            .insert({ ...fields, seller_id: sellerId, is_sold: false }).select().single();

      if (authIdentity.current.revision !== authRevision) return;
      if (error || !createdListing) {
        Alert.alert(editTarget ? 'Could Not Save Listing' : 'Could Not Publish Listing', error?.message || 'Listing not found or permission denied.');
        return;
      }

      // Editing public listing fields does not overwrite private contact details.
      if (editTarget) {
        await recordAuditLog('edit_listing', 'marketplace_listing', createdListing.id, 'Updated public listing details');
        if (authIdentity.current.revision !== authRevision) return;
        resetListingForm();
        await fetchMarketplaceListings();
        if (authIdentity.current.revision !== authRevision) return;
        await openListingDetail(createdListing);
        Alert.alert('Listing updated', 'Your changes have been saved.');
        return;
      }

      let contactError = null;
      if (contact) {
        const { error: saveError } = await supabase.from('listing_contacts').insert({
          listing_id: createdListing.id,
          seller_id: sellerId,
          contact,
        });
        contactError = saveError;
      }
      if (authIdentity.current.revision !== authRevision) return;

      await recordAuditLog(
        'create_listing',
        'marketplace_listing',
        createdListing?.id,
        `${itemTitle.trim()} (${formattedPrice})`
      );

      resetListingForm();
      await fetchMarketplaceListings();
      if (authIdentity.current.revision !== authRevision) return;
      if (contactError || access.photos) await openListingDetail(createdListing);
      if (contactError) {
        setContactDraft(contact);
        Alert.alert('Listing published', 'Your item is live, but its optional contact details could not be saved. You can retry using the private contact box on the listing.');
      } else {
        Alert.alert('Published', access.photos?'Open the listing to submit photos for review.':'Your item is now live on the CS Marketplace.');
      }
    } catch (err) {
      Alert.alert('Unexpected Error', err?.message || 'Something went wrong while publishing.');
    } finally {
      listingWriteInProgress.current = false;
      setPostingListing(false);
    }
  }

  function confirmDeleteListing(listing) {
    const sellerId = session?.user?.id;
    const authRevision = authIdentity.current.revision;
    if (!sellerId || isGuest || listing.seller_id !== sellerId || listingWriteInProgress.current) return;
    Alert.alert('Delete listing?', 'This will permanently remove the listing, its comments and optional contact details. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete listing', style: 'destructive', onPress: async () => {
        if (authIdentity.current.revision !== authRevision || listingWriteInProgress.current) return;
        listingWriteInProgress.current = true;
        setDeletingListing(true);
        try {
          const { data, error } = await supabase.from('marketplace_listings')
            .delete().eq('id', listing.id).eq('seller_id', sellerId).select('id').single();
          if (authIdentity.current.revision !== authRevision) return;
          if (error || !data) {
            Alert.alert('Could not delete listing', error?.message || 'Listing not found or permission denied.');
            return;
          }
          await recordAuditLog('delete_listing', 'marketplace_listing', listing.id, 'Seller deleted listing');
          if (authIdentity.current.revision !== authRevision) return;
          closeListingDetail();
          resetListingForm();
          await fetchMarketplaceListings();
          if (authIdentity.current.revision === authRevision) Alert.alert('Listing deleted', 'Your listing has been removed.');
        } catch (error) {
          if (authIdentity.current.revision === authRevision) Alert.alert('Could not delete listing', error?.message || 'Please try again.');
        } finally {
          listingWriteInProgress.current = false;
          setDeletingListing(false);
        }
      }},
    ]);
  }

  async function toggleListingSoldStatus(listingObj) {
    if(!marketOpen||!activeUserId||listingWriteInProgress.current)return;
    const revision=authIdentity.current.revision;
    listingWriteInProgress.current=true;
    try {
      const write=supabase.from('marketplace_listings').update({is_sold:!listingObj.is_sold}).eq('id',listingObj.id);
      const current=listingObj.is_sold==null?write.is('is_sold',null):write.eq('is_sold',listingObj.is_sold);
      const {data,error}=await current.select('id,is_sold').maybeSingle();
      if(authIdentity.current.revision!==revision)return;
      if(!data||error)Alert.alert('Listing status unchanged','Refresh and check that you can still edit this listing.');
      else setSelectedListing(previous=>previous?.id===data.id?{...previous,is_sold:data.is_sold}:previous);
      await fetchMarketplaceListings();
    } catch {
      if(authIdentity.current.revision===revision)Alert.alert('Listing status unconfirmed','Refresh before trying again.');
    } finally {listingWriteInProgress.current=false;}
  }

  /** @param {string} listingId @param {{sellerOnly?: boolean, current?: () => boolean}} [options] */
  async function openListingById(listingId, { sellerOnly = false, current = () => true } = {}) {
    const revision = authIdentity.current.revision;
    if (!marketOpen||!session?.user?.id||isGuest) return false;
    const { data: listing, error } = await supabase.from('marketplace_listings')
      .select('*').eq('id', listingId).maybeSingle();
    if (!current() || authIdentity.current.revision !== revision || error || !listing) return false;
    // Only open a notification intended for the currently signed-in seller.
    if (sellerOnly && listing.seller_id !== session?.user?.id) return false;
    if (blockedUserIds.includes(listing.seller_id)) return false;
    setActiveSection('marketplace');
    await openListingDetail(listing);
    return true;
  }

  async function openListingDetail(listingObj,{preserveDrafts=false}={}) {
    if(!preserveDrafts)resetListingForm();
    const loadedContact=listingContact?.contact||'';
    const request = ++listingDetailRequest.current;
    const authRevision = authIdentity.current.revision;
    setSelectedListing(listingObj);
    setListingComments([]);
    setListingContact(null);
    if(!preserveDrafts){setContactDraft('');setNewListingComment('');}
    setLoadingListingDetail(false);
    // Guests must not request either of the members-only tables.
    if (!session?.user?.id || isGuest || authIdentity.current.userId !== session.user.id) return;
    setLoadingListingDetail(true);
    try {
      const [comments, contact] = await Promise.all([
        supabase.from('marketplace_comments').select('*')
          .eq('listing_id', listingObj.id).order('created_at', { ascending: true }),
        supabase.from('listing_contacts').select('listing_id, contact')
          .eq('listing_id', listingObj.id).maybeSingle(),
      ]);
      if (listingDetailRequest.current !== request || authIdentity.current.revision !== authRevision) return;
      if (comments.error || contact.error) {
        Alert.alert('Could not load listing details', 'Please reopen the listing to try again.');
      }
      setListingComments(comments.data || []);
      setListingContact(contact.data || null);
      setContactDraft(previous=>!preserveDrafts||previous===loadedContact?contact.data?.contact||'':previous);
      return !comments.error&&!contact.error;
    } catch (error) {
      if (listingDetailRequest.current === request && authIdentity.current.revision === authRevision) {
        Alert.alert('Could not load listing details', error?.message || 'Please try again.');
      }
    } finally {
      if (listingDetailRequest.current === request && authIdentity.current.revision === authRevision) setLoadingListingDetail(false);
    }
  }

  async function saveListingContact() {
    const listing = selectedListing;
    const sellerId = session?.user?.id;
    const contact = contactDraft.trim();
    if (!listing || !sellerId || listing.seller_id !== sellerId || isGuest) return;
    if (contact.length > 300) {
      Alert.alert('Contact details too long', 'Please use no more than 300 characters.');
      return;
    }
    const authRevision = authIdentity.current.revision;
    const request = listingDetailRequest.current;
    setSavingListingContact(true);
    try {
      const { error } = contact
        ? await supabase.from('listing_contacts').upsert({ listing_id: listing.id, seller_id: sellerId, contact }, { onConflict: 'listing_id' })
        : await supabase.from('listing_contacts').delete().eq('listing_id', listing.id).eq('seller_id', sellerId);
      if (listingDetailRequest.current !== request || authIdentity.current.revision !== authRevision) return;
      if (error) {
        Alert.alert('Could not save contact details', error.message);
        return;
      }
      setListingContact(contact ? { listing_id: listing.id, contact } : null);
      setContactDraft(contact);
      Alert.alert('Saved', contact ? 'Your contact details are visible to signed-in members only.' : 'Your optional contact details have been removed.');
    } catch (error) {
      if (listingDetailRequest.current === request && authIdentity.current.revision === authRevision) {
        Alert.alert('Could not save contact details', error?.message || 'Please try again.');
      }
    } finally {
      setSavingListingContact(false);
    }
  }

  async function handleSendListingComment() {
    if (!newListingComment.trim() || !selectedListing || !session?.user || isGuest) return;
    const listing = selectedListing;
    const authRevision = authIdentity.current.revision;
    const request = listingDetailRequest.current;
    setSendingListingComment(true);
    try {
      const { data: comment, error: commentErr } = await supabase.from('marketplace_comments').insert({
        listing_id: listing.id,
        author_id: session.user.id,
        body: newListingComment.trim(),
      }).select('id').single();
      if (authIdentity.current.revision !== authRevision) return;
      if (!commentErr && comment?.id && listing.seller_id !== session.user.id) {
        // Do not retry automatically or treat an alert failure as a failed comment.
        requestServerPush({ kind: 'listing_comment', comment_id: comment.id });
      }
      if (listingDetailRequest.current !== request) return;
      if (commentErr) {
        Alert.alert('Could not post', commentErr.message);
        return;
      }
      setNewListingComment('');
      await openListingDetail(listing);
    } catch (error) {
      if (listingDetailRequest.current === request && authIdentity.current.revision === authRevision) {
        Alert.alert('Could not post', error?.message || 'Please try again.');
      }
    } finally {
      setSendingListingComment(false);
    }
  }

  // --- DISCUSSIONS, EMOJI REACTIONS & THREADED REPLIES ---
  async function openChannel(channel) {
    if (!canAccessChannel(channel)) {
      const clubName = clubs.find((c) => c.id === channel.club_id)?.name || 'this club';
      showPermissionWarning({
        title: 'Club Members Only',
        reason: `The ${clubName} discussion area is restricted to approved club members.`,
        actionLabel: isGuest ? 'Sign In / Register' : 'Go to Settings',
        onAction: isGuest
          ? handleSignOut
          : () => {
              setActiveSection('settings');
              setSettingsSubPage('profile');
            },
      });
      return;
    }
    const revision = authIdentity.current.revision;
    const request = ++channelReadRequest.current;
    const current = () => channelReadRequest.current === request && authIdentity.current.revision === revision;
    setSelectedChannel(channel);
    setThreadsRead('loading');
    closeDiscussionThread();
    setThreads([]);
    setThreadReactions([]);
    setThreadCommentCounts({});
    setCreatingThread(false);

    const { data: threadRows,error } = await supabase
      .from('discussion_threads')
      .select('*')
      .eq('channel_id', channel.id)
      .order('created_at', { ascending: false });

    if (!current()) return;
    if(error){setThreadsRead('error');return false;}
    const list=threadRows||[];
    setThreads(list);
    setThreadsRead('ready');

    if (list.length > 0) {
      const threadIds = list.map((t) => t.id);
      const [{ data: rxRows }, { data: postRows }] = await Promise.all([
        supabase.from('thread_reactions').select('*').in('thread_id', threadIds),
        supabase.from('discussion_posts').select('thread_id').in('thread_id', threadIds),
      ]);
      if (!current()) return;

      const countsMap = {};
      for (const p of postRows || []) {
        countsMap[p.thread_id] = (countsMap[p.thread_id] || 0) + 1;
      }
      setThreadReactions(rxRows || []);
      setThreadCommentCounts(countsMap);
    }
  }

  async function toggleThreadReaction(threadId, reactionType) {
    if (isGuest) {
      showPermissionWarning({
        title: 'Sign In to React',
        reason: 'Sign in with a free account to react to posts.',
        actionLabel: 'Sign In / Register',
        onAction: handleSignOut,
      });
      return;
    }

    const activeUserId = session?.user?.id || (await supabase.auth.getUser())?.data?.user?.id;
    if (!activeUserId) {
      Alert.alert('Session Expired', 'Please sign out and sign back in to react to posts.');
      return;
    }

    const existing = threadReactions.find(
      (r) => r.thread_id === threadId && r.user_id === activeUserId && r.reaction_type === reactionType
    );

    if (existing) {
      const { error } = await supabase.from('thread_reactions').delete().eq('id', existing.id);
      if (error) {
        Alert.alert('Reaction Error', error.message);
        return;
      }
    } else {
      const { error } = await supabase.from('thread_reactions').insert({
        thread_id: threadId,
        user_id: activeUserId,
        reaction_type: reactionType,
      });
      if (error) {
        Alert.alert('Reaction Error', error.message);
        return;
      }
    }

    const { data: rxRows } = await supabase
      .from('thread_reactions')
      .select('*')
      .eq('thread_id', threadId);

    setThreadReactions((prev) => [
      ...prev.filter((r) => r.thread_id !== threadId),
      ...(rxRows || []),
    ]);
  }

  async function handleCreateThread() {
    const channel = selectedChannel;
    const userId = session?.user?.id;
    if (!newThreadTitle.trim() || !newThreadFirstPost.trim() || !userId || !channel || loading) return;
    const revision = authIdentity.current.revision;
    setLoading(true);
    try {
      const { data: threadData, error } = await supabase.rpc('create_discussion_with_first_post', {
        p_channel_id: channel.id,
        p_title: newThreadTitle.trim(),
        p_body: newThreadFirstPost.trim(),
        p_image_url: null,
      }).single();
      if (authIdentity.current.revision !== revision) return;
      if (error || !threadData) {
        Alert.alert('Could not create discussion', error?.message === 'Please reword this text before posting.'
          ? error.message : 'Please try again.');
        return;
      }
      await recordAuditLog(
        'create_topic',
        'discussion_thread',
        threadData.id,
        `${newThreadTitle.trim()} (${channel.title})`
      );
      if (authIdentity.current.revision !== revision) return;
      setNewThreadTitle('');
      setNewThreadFirstPost('');
      setCreatingThread(false);
      await openChannel(channel);
      if (authIdentity.current.revision === revision) await openThread(threadData, channel);
    } catch (_error) {
      if (authIdentity.current.revision === revision) Alert.alert('Could not save discussion', 'Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchThreadPosts(thread, channel) {
    if (!channel || thread.channel_id !== channel.id || !canAccessChannel(channel)) return;
    if (channel.scope === 'club' && !channel.club_id) return;
    const request = ++threadReadRequest.current;
    setPostsRead('loading');
    const revision = authIdentity.current.revision;
    const current = () => threadReadRequest.current === request && authIdentity.current.revision === revision;
    const { data, error } = await supabase.from('discussion_posts')
      .select('*')
      .eq('thread_id', thread.id)
      .order('created_at', { ascending: true });
    if (!current()) return;
    if (error) {
      setPosts([]);
      setPostsRead('error');
      return;
    }
    const clubId = channel.scope === 'club' ? channel.club_id : null;
    const resolved = await resolveDiscussionPhotos(data || [], clubId, supabase.storage);
    if (!current()) return;
    setPosts(resolved);
    setPostsRead('ready');
    return resolved.length;
  }

  async function openThread(thread, channel = selectedChannel) {
    if (!channel || !canAccessChannel(channel)) return;
    setSelectedThread(thread);
    setReplyingToPost(null);
    setPosts((currentPosts) => currentPosts.filter((post) => post.thread_id === thread.id));
    await fetchThreadPosts(thread, channel);
  }

  async function openThreadById(threadId, current) {
    const { data, error } = await supabase.from('discussion_threads')
      .select('id,channel_id,author_id,title,created_at,discussion_channels(*)')
      .eq('id', threadId)
      .maybeSingle();
    if (!current() || error || !data) return false;
    const { discussion_channels: channel, ...thread } = data;
    if (!channel || !canAccessChannel(channel) || blockedUserIds.includes(thread.author_id)) return false;
    setActiveSection('forums');
    const channelRequest = channelReadRequest.current + 1;
    await openChannel(channel);
    if (!current() || channelReadRequest.current !== channelRequest) return true;
    await openThread(thread, channel);
    return true;
  }

  const routeNotification = useEffectEvent(response => {
    const data = response.notification.request.content.data;
    if (data?.news) {
      setActiveSection('news');
      fetchNews();
    } else if (activeUserId && typeof data?.clubId === 'string') {
      if (typeof data.eventId === 'string') {
        jumpToClubHubById(data.clubId);
      } else {
        navigateToSection('home');
        fetchClubEventsAndAvailability();
      }
    } else if (activeUserId && typeof data?.championshipId === 'string') {
      openChampionship(data.championshipId);
    } else if (activeUserId && typeof data?.eventId === 'string') {
      if (data.matchResult) openMatchById(data.eventId);
      else setActiveSection('hub');
    } else if (activeUserId && typeof data?.listingId === 'string') {
      openListingById(data.listingId, { sellerOnly: true });
    }
  });

  const openSharedContent = useEffectEvent(async (target) => {
    const revision = authIdentity.current.revision;
    const current = () => authIdentity.current.revision === revision && handledShare.current === target.key;
    let opened = false;
    try {
      if (target.kind === 'match') opened = await openMatchById(target.id, current);
      if (target.kind === 'marketplace') opened = await openListingById(target.id, { current });
      if (target.kind === 'thread') opened = await openThreadById(target.id, current);
      if (target.kind === 'club' || target.kind === 'league') opened = openFeaturedAssociation(target.kind,target.id,false);
    } catch (_error) {
      // Use the same message for missing, restricted and unavailable content.
    }
    if (current() && !opened) {
      Alert.alert('Link unavailable', 'The item may have been removed or need access from a different account.');
    }
  });

  useEffect(() => {
    if (!sharedContent || !authReady || homeDataLoading || (!activeUserId && !isGuest)) return;
    if (authIdentity.current.userId !== activeUserId || handledShare.current === sharedContent.key) return;
    handledShare.current = sharedContent.key;
    openSharedContent(sharedContent);
  }, [sharedContent, authReady, homeDataLoading, activeUserId, isGuest]);

  // Expo also supplies the response that launched a terminated app.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = Notifications.addNotificationResponseReceivedListener(setNotificationResponse);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' || !authReady || homeDataLoading) return;
    if (authIdentity.current.userId !== activeUserId) return;
    const response = notificationResponse ?? Notifications.getLastNotificationResponse();
    if (!response) return;
    const request = response.notification.request;
    if (handledNotification.current === request.identifier) return;
    const frame = requestAnimationFrame(() => {
      if (authIdentity.current.userId !== activeUserId) return;
      handledNotification.current = request.identifier;
      Notifications.clearLastNotificationResponse();
      if (response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) routeNotification(response);
    });
    return () => cancelAnimationFrame(frame);
  }, [authReady, homeDataLoading, notificationResponse, activeUserId, clubs]);

  async function handleSendReply() {
    const userId = session?.user?.id;
    const thread = selectedThread;
    const channel = selectedChannel;
    if (!replyText.trim() || !userId || !thread || !channel || sendingReply) return;
    const revision = authIdentity.current.revision;
    const request = threadReadRequest.current;
    setSendingReply(true);
    try {
      const { error } = await supabase.from('discussion_posts').insert({
        thread_id: thread.id,
        author_id: userId,
        parent_post_id: replyingToPost?.id || null,
        body: replyText.trim(),
      });
      if (authIdentity.current.revision !== revision || threadReadRequest.current !== request) return;
      if (error) {
        Alert.alert('Could not send reply', error.message === 'Please reword this text before posting.'
          ? error.message : 'Please try again.');
        return;
      }
      setReplyText('');
      setReplyingToPost(null);
      const replyCount = await fetchThreadPosts(thread, channel);
      if (replyCount !== undefined && authIdentity.current.revision === revision) {
        setThreadCommentCounts((prev) => ({
          ...prev,
          [thread.id]: replyCount,
        }));
      }
    } catch (_error) {
      if (authIdentity.current.revision === revision && threadReadRequest.current === request) {
        Alert.alert('Could not send reply', 'Please try again.');
      }
    } finally {
      setSendingReply(false);
    }
  }

  function optionsForMembership(row) {
    if (!adult || !canManageMemberships(row.club_id)) return [];
    return membershipRoleOptions(row, activeUserId, {globalAdmin:isGlobalAdmin,secretary:isClubSecretary(row.club_id)});
  }

  function canRemoveClubMember(row) {
    return row.status==='approved' && isClubSecretary(row.club_id) && optionsForMembership(row).length>0;
  }

  async function runMembershipAction(row,action,roles=null) {
    if (!activeUserId || membershipWriteBusy.current) return;
    const revision=authIdentity.current.revision;
    membershipWriteBusy.current=true;
    setMembershipBusyId(row.id);
    try {
      const {error}=await supabase.rpc('change_club_membership',{
        p_membership:row.id,p_revision:row.membership_revision,p_action:action,p_roles:roles,
      });
      if(authIdentity.current.revision!==revision)return;
      setMembershipRefresh(value=>value+1);
      await Promise.all([fetchPublicData(),fetchUserProfile(activeUserId),fetchClubEventsAndAvailability()]);
      if(authIdentity.current.revision!==revision)return;
      if(error)Alert.alert('Membership unchanged',membershipError(error));
      else Alert.alert({
        approve:'Member approved',decline:'Request declined',roles:'Roles updated',remove:'Member removed',
        leave:row.status==='pending'?'Request withdrawn':'Club membership ended',
      }[action]);
    } catch {
      if(authIdentity.current.revision===revision){
        setMembershipRefresh(value=>value+1);
        Alert.alert('Membership save unconfirmed','Refresh the club before trying again.');
      }
    } finally {
      membershipWriteBusy.current=false;
      if(authIdentity.current.revision===revision)setMembershipBusyId(null);
    }
  }

  function editClubMembership(row,action,role) {
    const options=optionsForMembership(row);
    if (!options.length || membershipWriteBusy.current) return;
    if(action==='guardian'||(action==='approve'&&(row.is_junior||juniorRows.includes(row.id)))) {
      return confirmGuardian(row.id,action==='approve');
    }
    if(action==='roles'&&options.includes(role))return runMembershipAction(row,action,toggleClubRole(row.roles||[],role));
    if(action==='approve')return runMembershipAction(row,action);
    if(action==='decline'||(action==='remove'&&canRemoveClubMember(row))){
      const revision=authIdentity.current.revision;
      const decline=action==='decline';
      Alert.alert(decline?'Decline this request?':'Remove this member?',
        'Their account will remain active and they can request to join the club again.',[
          {text:'Cancel',style:'cancel'},
          {text:decline?'Decline':'Remove',style:'destructive',onPress:()=>{
            if(authIdentity.current.revision===revision)void runMembershipAction(row,action);
          }},
        ]);
    }
  }

  function confirmGuardian(id,confirmed){
    Alert.alert(confirmed?'Guardian permission required':'Withdraw guardian permission',
      confirmed?'As club secretary, confirm parental or guardian permission under club safeguarding procedures. This decision is logged.':'Membership will return to pending and affected availability replies will be removed.',[
       {text:'Cancel',style:'cancel'},{text:confirmed?'I confirm permission':'Withdraw',onPress:async()=>{
        const {error}=await supabase.rpc('junior_membership',{request_id:id,consent_confirmed:confirmed});
        if(error)return Alert.alert('Check secretary authority and membership status');
        setMembershipRefresh(value=>value+1);
        await fetchPublicData();
       }}]);
  }

  const authors=useMemo(()=>authorDirectory(allProfiles,allUserRoles),[allProfiles,allUserRoles]);
  function getAuthorInfo(authorId) {
    return authors.get(authorId)||{name:'Member',roles:['spectator']};
  }

  async function toggleUserClubMembership(clubId) {
    if (!session?.user) return;
    const existing = userClubMemberships.find((m) => m.club_id === clubId);
    if (existing) {
      if (existing.roles?.includes('club_secretary') || existing.roles?.includes('manager')) return;
      return runMembershipAction(existing,'leave');
    } else {
      const clubName = clubs.find((c) => c.id === clubId)?.name || 'this club';
      const {data,error}=await supabase.from('user_roles').insert({
        user_id: session.user.id, club_id:clubId, roles:['spectator'],status:isGlobalAdmin?'approved':'pending',
      }).select('id,club_id,roles,status,membership_revision').single();
      if (error) return Alert.alert('Could not join this club',error.message);
      if (authIdentity.current.userId!==session.user.id) return;
      setUserClubMemberships(rows=>[...rows.filter(row=>row.club_id!==clubId),data]);
      if (!isGlobalAdmin) {
        Alert.alert('Join Request Sent', `Request sent to ${clubName} Club Secretary & Managers.`);
      }
    }
    fetchUserProfile(session.user.id);
    fetchPublicData();
  }

  async function toggleSelfBaseRole(roleToToggle) {
    if (!session?.user || !userProfile) return;
    const current = userProfile.base_roles || ['spectator'];
    const updated = current.includes(roleToToggle)
      ? current.length > 1
        ? current.filter((r) => r !== roleToToggle)
        : current
      : [...current, roleToToggle];
    await supabase.from('profiles').update({ base_roles: updated }).eq('id', session.user.id);
    await fetchUserProfile(session.user.id);
    await fetchPublicData();
  }

  async function handleAuth() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return;
    setLoading(true);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) Alert.alert('Sign in failed', error.message);
      } else {
        if (!fullName.trim()) {
          Alert.alert('Name needed', 'Please enter your full name.');
          return;
        }
        if (password.length < 8) {
          Alert.alert('Password too short', 'Please use at least 8 characters.');
          return;
        }
        if (ageBand!=='adult') return Alert.alert('Age declaration required','Select the applicable age group to register.');
        if (!acceptedTerms) {
          Alert.alert('Terms of Use', 'Please tick the box to accept the Terms of Use and Privacy Notice.');
          return;
        }
        const cleanRoles = selectedRoles.length > 0 ? selectedRoles : ['spectator'];
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { age_band:ageBand,terms_accepted:true,full_name: fullName.trim(), roles: cleanRoles, club_ids: selectedClubIds },
          },
        });
        if (error) {
          Alert.alert(
            'Registration unavailable',
            'We could not complete registration right now. Try again later or use Email technical support.'
          );
        } else if (data?.session && data?.user) {
          // The identity-change effect creates the profile and loads the data.
        } else if (data?.user) {
          Alert.alert(
            'Check your email',
            'If registration can continue, you’ll receive a confirmation email. Open the link, then sign in here.'
          );
          setAuthMode('login');
        }
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestPasswordReset() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      Alert.alert('Email needed', 'Enter the email address you registered with.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    setLoading(false);
    if (error) {
      Alert.alert('Could not send code', error.message);
      return;
    }
    setAuthMode('reset_code');
    Alert.alert('Check your email', 'If that address has an account, we have sent you a code.');
  }

  async function handleConfirmPasswordReset() {
    const cleanEmail = email.trim().toLowerCase();
    const code = resetCode.trim();
    if (!code || newPassword.length < 8) {
      Alert.alert('Almost there', 'Enter the code from your email and a new password of at least 8 characters.');
      return;
    }
    setLoading(true);
    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: code,
      type: 'recovery',
    });
    if (verifyErr) {
      setLoading(false);
      Alert.alert('Code not accepted', verifyErr.message);
      return;
    }
    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    setLoading(false);
    if (updateErr) {
      Alert.alert('Could not set new password', updateErr.message);
      return;
    }
    setResetCode('');
    setNewPassword('');
    setPassword('');
    setAuthMode('login');
    Alert.alert('Password updated', 'You are now signed in.');
  }

  // ---- Safety: blocking, reporting, deleting ----
  async function fetchBlockedUsers(uid) {
    if (!uid) return;
    const revision = authIdentity.current.revision;
    const request = ++blockListRevision.current;
    const { data } = await supabase.from('user_blocks').select('blocked_id').eq('blocker_id', uid);
    if (revision === authIdentity.current.revision && request === blockListRevision.current && authIdentity.current.userId === uid && data) setBlockedUserIds(data.map((b) => b.blocked_id));
  }

  async function blockUser(targetId) {
    if (!session?.user?.id || !targetId || targetId === session.user.id) return;
    const revision = authIdentity.current.revision;
    const { error } = await supabase
      .from('user_blocks')
      .insert({ blocker_id: session.user.id, blocked_id: targetId });
    if (authIdentity.current.revision !== revision) return;
    if (error && error.code !== '23505') {
      Alert.alert('Could not block', error.message);
      return;
    }
    blockListRevision.current += 1;
    setBlockedUserIds((prev) => [...new Set([...prev, targetId])]);
    // Invalidate pending reads and discard any contact already on screen.
    if (selectedListing?.seller_id === targetId) closeListingDetail();
    if (selectedThread?.author_id === targetId) closeDiscussionThread();
    else if (replyingToPost?.authorId === targetId) setReplyingToPost(null);
  }

  async function unblockUser(targetId) {
    if (!session?.user?.id) return;
    const revision = authIdentity.current.revision;
    const { error } = await supabase
      .from('user_blocks')
      .delete()
      .eq('blocker_id', session.user.id)
      .eq('blocked_id', targetId);
    if (authIdentity.current.revision !== revision) return;
    if (error) {
      Alert.alert('Could not unblock', error.message);
      return;
    }
    blockListRevision.current += 1;
    setBlockedUserIds((prev) => prev.filter((id) => id !== targetId));
  }

  async function submitReport(reason) {
    const target = reportTarget;
    setReportTarget(null);
    if (!target || !session?.user?.id) return;
    const { error } = await supabase.rpc('submit_case', {
      kind: target.type,
      item: target.id,
      category: reason,
    });
    if (error) {
      Alert.alert('Could not send report', 'This item may be unavailable, already reported or subject to a reporting limit.');
      return;
    }
    const canBlock = target.authorId && target.authorId !== session.user.id;
    Alert.alert(
      'Report sent',
      'Your report will be routed for review. You can find its reference in Settings & Help.',
      canBlock
        ? [
            { text: 'Done', style: 'cancel' },
            { text: 'Also block this member', style: 'destructive', onPress: () => blockUser(target.authorId) },
          ]
        : [{ text: 'OK' }]
    );
  }

  function confirmDelete(what, action) {
    Alert.alert(`Delete this ${what}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: action },
    ]);
  }

  function handleDeleteThread(thread) {
    confirmDelete('post', async () => {
      const { error } = await supabase.from('discussion_threads').delete().eq('id', thread.id);
      if (error) {
        Alert.alert('Could not delete', error.message);
        return;
      }
      await recordAuditLog('delete_topic', 'discussion_thread', thread.id, thread.title);
      closeDiscussionThread();
      if (selectedChannel) await openChannel(selectedChannel);
    });
  }

  function handleDeletePost(post) {
    confirmDelete('comment', async () => {
      const { error } = await supabase.from('discussion_posts').delete().eq('id', post.id);
      if (error) {
        Alert.alert('Could not delete', error.message);
        return;
      }
      if (selectedThread) await openThread(selectedThread);
    });
  }

  function handleDeleteListingComment(comment) {
    confirmDelete('comment', async () => {
      const { error } = await supabase.from('marketplace_comments').delete().eq('id', comment.id);
      if (error) {
        Alert.alert('Could not delete', error.message);
        return;
      }
      if (selectedListing) await openListingDetail(selectedListing);
    });
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete your account?',
      'This removes your account and personal photos. Official fixture attachments are retained separately and may be held for a privacy review. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete forever',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            const { data, error } = await supabase.functions.invoke('delete-account-media', {
              body: { confirm: 'DELETE' },
            });
            setDeletingAccount(false);
            if (error || data?.error) {
              let message = data?.error || `Something went wrong. Please try again or email ${SUPPORT_EMAIL}.`;
              try {
                const body = await error?.context?.json?.();
                if (body?.error) message = body.error;
              } catch (_err) {}
              Alert.alert('Could not delete account', message);
              return;
            }
            await handleSignOut();
            Alert.alert('Account deleted', 'Your account has been deleted.');
          },
        },
      ]
    );
  }

  function readScreenData(key,userId) {
    switch(key){
      case 'identity': return fetchUserProfile(userId);
      case 'directory': return fetchPublicData();
      case 'membership': return setMembershipRefresh(value=>value+1);
      case 'events': return fetchClubEventsAndAvailability();
      case 'catalog': return fetchLeagueCatalog();
      case 'news': return fetchNews();
      case 'standings': return fetchLeagueStandings();
      case 'automaticStandings': return setAutomaticRefresh(value=>value+1);
      case 'marketplace': return marketOpen?fetchMarketplaceListings():null;
      case 'openListing': return marketOpen&&selectedListing?refreshListingDetail(selectedListing.id):null;
      case 'openMatch': return viewingMatchId?refreshActiveMatch(viewingMatchId).then(Boolean):null;
      case 'followedClubs': return fetchFollowedClubs(userId);
      case 'matchFollows': return fetchMatchFollows(userId);
      case 'featured': return setFeaturedRefresh(value=>value+1);
      case 'regulations': return setRegulationsRefresh(value=>value+1);
      case 'championships': return setChampionshipRefresh(value=>value+1);
      case 'discussion': return !forumOpen?null:selectedThread?fetchThreadPosts(selectedThread,selectedChannel):selectedChannel?openChannel(selectedChannel):null;
      case 'reports': return fetchAdminReports();
      case 'audit': return fetchAdminAuditLogs();
    }
  }

  async function refreshListingDetail(id) {
    const current=beginRead('listing-detail-refresh');
    const detail=listingDetailRequest.current;
    const {data,error}=await supabase.from('marketplace_listings').select('*').eq('id',id).maybeSingle();
    if(!current()||listingDetailRequest.current!==detail)return;
    if(error||!data||blockedUserIds.includes(data.seller_id)){
      closeListingDetail();
      return false;
    }
    return openListingDetail(data,{preserveDrafts:true});
  }

  async function handleRefresh() {
    if(refreshBusy.current)return;
    const {revision,userId}=authIdentity.current;
    const section=activeSection;
    const current=()=>authIdentity.current.revision===revision;
    refreshBusy.current=true;
    setRefreshing(true);
    setRefreshNotice(null);
    try {
      if(section==='personal')refreshPersonal(n=>n+1);
      const results=await Promise.all(refreshReads(section,!!userId).map(key=>readScreenData(key,userId)));
      if(current()&&results.includes(false))setRefreshNotice({section,message:'Some information could not refresh. Pull down to try again.'});
    } catch {
      if(current())setRefreshNotice({section,message:'Could not refresh. Check your connection and try again.'});
    } finally {
      if(current()){
        refreshBusy.current=false;
        setRefreshing(false);
      }
    }
  }

  async function handleSignOut() {
    const binding = devicePushBinding.current;
    if (binding.signingOut) return;
    const { userId, revision } = authIdentity.current;
    binding.signingOut = true;
    try {
      await binding.pending;
      if (authIdentity.current.revision !== revision) return;
      if (userId && binding.token) {
        await setDevicePushBinding(userId, binding.token, false);
      }
      if (authIdentity.current.revision !== revision) return;
      const { error } = await supabase.auth.signOut();
      if (error) {
        Alert.alert('Could not sign out', 'Please try again.');
        return;
      }
    } finally {
      binding.signingOut = false;
    }
    setBlockedUserIds([]);
    setFollowedClubIds([]);
    setMatchFollows([]);setMatchFollowsLoaded(false);setOnlyFollowedMatches(false);
    setIsGuest(false);
    setSelectedChannel(null);
    closeDiscussionThread();
    setSelectedListing(null);
    setViewingMatchId(null);
    setViewingChampionshipId(null);
    setSelectedCountry(null);
    setSelectedClubRegion(null);
    setViewingClub(null);
    setManagingClub(null);
    setSelectedAdminUser(null);
    setSettingsSubPage('menu');
    setActiveSection('home');
  }

  const approvedUserClubNames = userClubMemberships
    .filter((m) => m.status === 'approved')
    .map((m) => clubs.find((c) => c.id === m.club_id)?.name)
    .filter(Boolean);

  const championshipIndex = useChampionshipIndex(activeSection==='hub' || activeSection==='admin' || activeSection==='delegated_admin',
    session?.user?.id, championshipRefresh);
  const groupedMeetingIds = new Set(championshipIndex.meetings.filter(m =>
    championshipIndex.editions.some(c=>c.id===m.edition_id && c.status!=='draft')).map(m=>m.event_id));

  function openChampionship(id) {
    setViewingMatchId(null);
    setCreatingFixtureInHub(false);
    setViewingChampionshipId(id);
    setActiveSection('hub');
    mainScroll.current?.scrollTo({y:0,animated:false});
  }
  function closeChampionship() {
    setViewingChampionshipId(null);
    setChampionshipRefresh(value=>value+1);
  }

  const nowMs = clock.now;
  const tool=ownGrants.find(g=>g.id===toolId);
  const allMatchEvents = clubEvents.filter((ev) => ev.event_type === 'match');
  const activeViewingMatch = viewingMatchId
    ? allMatchEvents.find((m) => m.id === viewingMatchId) || null
    : null;

  const myFixtureClubIds = [
    ...new Set([
      ...userClubMemberships.filter((m) => m.status === 'approved').map((m) => m.club_id),
      ...followedClubIds,
    ]),
  ];
  const followedMatchIds=new Set(matchFollows.map(f=>f.event_id));
  const activeMatchFollow=activeViewingMatch?matchFollows.find(f=>f.event_id===activeViewingMatch.id):null;
  const automaticFixtureLeague = activeViewingMatch?.event_type === 'match' &&
    activeViewingMatch.event_timestamp && new Date(activeViewingMatch.event_timestamp).getUTCFullYear() >= 2027 &&
    automaticFormats[activeViewingMatch.competition]
    ? leagueCatalog.find(league => league.name === activeViewingMatch.competition) : null;

  const matchesMyClubs = (ev) => (!onlyMyClubs || myFixtureClubIds.some((cid) => eventInvolvesClub(ev, cid))) && (!onlyFollowedMatches||followedMatchIds.has(ev.id));

  const upcomingMatches = allMatchEvents
    .filter((ev) => {
      const categoryMatch =
        leagueCategoryFilter === 'All' ||
        (leagueCatalog.find(l => l.name === ev.competition)?.standings_group || getCompetitionCategory(ev.competition)) === leagueCategoryFilter;
      if (!categoryMatch) return false;
      if (!onlyMyClubs && !onlyFollowedMatches && leagueCategoryFilter==='All' && groupedMeetingIds.has(ev.id)) return false;
      if (!matchesMyClubs(ev)) return false;
      return isUpcomingFixture(ev, nowMs);
    })
    .sort((a, b) => {
      const ta = a.event_timestamp ? new Date(a.event_timestamp).getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.event_timestamp ? new Date(b.event_timestamp).getTime() : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    });

  const weekendFixtures=weekendSchedule(upcomingMatches,trackDateKey,new Date(nowMs));

  const allPastMatches = allMatchEvents
    .filter(
      (ev) =>
        !isUpcomingFixture(ev, nowMs) && matchesMyClubs(ev)
          && (onlyMyClubs || onlyFollowedMatches || leagueCategoryFilter!=='All' || !groupedMeetingIds.has(ev.id))
    )
    .sort((a, b) => new Date(b.event_timestamp).getTime() - new Date(a.event_timestamp).getTime());

  const showChampionshipGroups = !onlyMyClubs && !onlyFollowedMatches && leagueCategoryFilter === 'All';
  const today = trackDateKey({event_timestamp:new Date(nowMs).toISOString(),event_timezone:clock.zone});
  const liveMeetingIds = new Set(allMatchEvents.filter(fixture => fixture.is_live).map(fixture => fixture.id));
  const liveChampionshipIds = new Set(championshipIndex.meetings.filter(meeting => liveMeetingIds.has(meeting.event_id)).map(meeting => meeting.edition_id));
  const upcomingChampionships = championshipIndex.editions.filter(edition =>
    liveChampionshipIds.has(edition.id) ||
    (edition.status === 'published' && edition.ends_on >= today));
  const pastChampionships = championshipIndex.editions.filter(edition => !upcomingChampionships.includes(edition));
  const upcomingMonthGroups = groupMatchCards(upcomingMatches, showChampionshipGroups ? upcomingChampionships : []);
  const archiveYears = [
    ...new Set([
      new Date().getFullYear(),
      ...allPastMatches.map((m) => trackYear(m)),
      ...(showChampionshipGroups ? pastChampionships.map(edition => Number(edition.ends_on.slice(0,4))) : []),
    ]),
  ].sort((a, b) => b - a);

  const effectiveArchiveYear = archiveYears.includes(selectedArchiveYear)
    ? selectedArchiveYear
    : archiveYears[0];

  const filteredPastMatches = allPastMatches.filter((m) => {
    const yearMatch = trackYear(m) === effectiveArchiveYear;
    const categoryMatch =
      leagueCategoryFilter === 'All' ||
      (leagueCatalog.find(l => l.name === m.competition)?.standings_group || getCompetitionCategory(m.competition)) === leagueCategoryFilter;
    return yearMatch && categoryMatch;
  });

  const pastMonthGroups = groupMatchCards(filteredPastMatches,
    showChampionshipGroups ? pastChampionships.filter(edition => Number(edition.ends_on.slice(0,4)) === effectiveArchiveYear) : [], true);


  const combinedRoles = [
    ...new Set([
      ...(userProfile?.base_roles || []),
      ...userClubMemberships.filter((m) => m.status === 'approved').flatMap((m) => m.roles || []),
    ]),
  ].filter((role) => role !== 'admin');

  const visibleGlobalRoles = combinedRoles.length > 0 ? combinedRoles : ['spectator'];
  const managedClubIds = new Set(clubs.filter((club) => canManageMemberships(club.id)).map((club) => club.id));
  const pendingJoinRequests = isGuest ? [] : allUserRoles.filter(
    (row) => row.status === 'pending' && managedClubIds.has(row.club_id)
  );
  const pendingJoinRequestsByClub = new Map();
  for (const request of pendingJoinRequests) {
    pendingJoinRequestsByClub.set(request.club_id, (pendingJoinRequestsByClub.get(request.club_id) || 0) + 1);
  }

  const visibleChannels = channels.filter((ch) => {
    if (ch.title.toLowerCase().includes('marketplace')) return false;
    return canAccessChannel(ch);
  });

  const filteredListings=useMemo(()=>filterMarketplace(listings,marketplaceFilter,marketplaceSearch),
    [listings,marketplaceFilter,marketplaceSearch]);

  const myClubIds = userClubMemberships.filter((m) => m.status === 'approved').map((m) => m.club_id);
  const myNotifiedEvents = clubEvents.filter(
    (ev) =>
      myClubIds.some((cId) => eventInvolvesClub(ev, cId)) &&
      ev.notification_sent_at !== null &&
      (!ev.event_timestamp || new Date(ev.event_timestamp).getTime() >= nowMs)
  );

  const myClubAnnouncements =
    userProfile?.notify_announcements === false
      ? []
      : clubAnnouncements.filter((ann) => {
          if (dismissedAnnouncementIds.includes(ann.id)) return false;
          if (isGlobalAdmin) return true;
          const membership = userClubMemberships.find(
            (m) => m.club_id === ann.club_id && m.status === 'approved'
          );
          return membership && (membership.roles || []).some((r) => (ann.target_roles || []).includes(r));
        });

  // Alphabetically sorted leagues for the active Standings Region
  const archivedLeagueNames=new Set(leagueCatalog.filter(league=>league.archived_at).map(league=>league.name));
  const leagueOptions = [...new Set([...SORTED_COMPETITIONS, ...leagueCatalog.map(l => l.name), ...allMatchEvents.map(m => m.competition).filter(Boolean)])].filter(name=>!archivedLeagueNames.has(name)||clubEvents.find(event=>event.id===editingFixtureDetails)?.competition===name).sort((a,b) => a.localeCompare(b));
  const managedFixtures=tool?.permission==='manage_fixtures'
    ? scopedRecords(tool,allMatchEvents,clubs,leagueCatalog).filter(canEditFixtureDetails) : [];
  const managedLeagues=tool?.permission==='manage_standings'
    ? scopedRecords(tool,leagueCatalog,clubs,leagueCatalog) : [];
  const managedFixture=managedFixtures.find(event=>event.id===editingFixtureDetails);
  const filteredFixtures=managedFixtures.filter(event=>
    (!filters.competition || event.competition===filters.competition) &&
    (!filters.status || fixtureStatus(event,nowMs)===filters.status) &&
    (!filters.date || trackDateKey(event)===filters.date));
  function returnToTools(){
    setEditingFixtureDetails(null);
    resetStandingDraft();
    navigateToSection('delegated_admin');
    mainScroll.current?.scrollTo({y:0,animated:false});
  }
  const standingsGroups = LEAGUE_CATEGORY_FILTERS.filter(g => g !== 'All').map(region => ({
    region,
    leagues: [...new Set([
      ...(STANDINGS_REGIONS.find(g => g.region === region)?.leagues || []),
      ...leagueCatalog.filter(l => l.in_standings && l.standings_group === region).map(l => l.name),
      ...standingsRows.filter(r => r.region_group === region).map(r => r.league_name),
    ])].sort((a,b) => a.localeCompare(b)),
  })).filter(g => g.leagues.length > 0);
  const activeRegionLeaguesSorted = standingsGroups.find(g => g.region === selectedStandingsRegion)?.leagues || [];

  const filteredStandingsRows = standingsRows.filter(
    (r) =>
      (r.season_year || 2026) === selectedStandingsSeason &&
      r.league_name === selectedStandingsLeague
  );

  const manualLayout = standingsLayout(width, fontScale, filteredStandingsRows);
  const drawerMenuItems = [
    { key: 'home', label: 'Home', icon: 'home' },
    { key: 'hub', label: 'Results & Match Centre', icon: 'calendar' },
    { key: 'news', label: 'News & Notices', icon: 'news' },
    { key: 'featured', label: 'Featured', icon: 'news' },
    { key: 'standings', label: 'League Standings', icon: 'trophy' },
    { key: 'my_clubs', label: 'My Clubs', icon: 'clubs', count: userClubMemberships.length },
    { key: 'directory', label: 'Club Directory', icon: 'directory' },
    { key: 'regulations', label: 'Rules & Regulations', icon: 'news' },
    { key: 'marketplace', label: 'CS Marketplace', icon: 'market', count: listings.filter((l) => !l.is_sold).length },
    { key: 'forums', label: 'Discussions', icon: 'chat' },
    { key:'personal',label:'My Hub',icon:'person' },
    { key: 'settings', label: 'Settings & Help', icon: 'settings' },
  ];
  if (isGlobalAdmin && !isGuest) {
    drawerMenuItems.push({ key: 'admin', label: 'Global Admin', icon: 'admin' });
  } else if(canModerate&&!isGuest) drawerMenuItems.push({key:'moderation',label:'Moderation',icon:'admin'});

  if (!isGuest && !isGlobalAdmin && ownGrants.length) drawerMenuItems.push({key:'delegated_admin',label:'My admin tools',icon:'admin'});

  if (canManageFeatured) drawerMenuItems.push({key:'manage_featured',label:'Manage Featured Content',icon:'admin'});

  function openFeaturedAssociation(kind,id,notify = true) {
    if (kind === 'match') {
      const match = allMatchEvents.find(event => event.id === id);
      if (match) { navigateToSection('hub'); openMatchDetail(match); return true; }
    }
    if (kind === 'club') {
      const club = clubs.find(item => item.id === id);
      if (club) {
        navigateToSection('directory');
        setSelectedCountry('United Kingdom');
        setSelectedClubRegion(club.region);
        setRosterRoleFilter('all');
        setClubPanel(null);
    setViewingClub(club);
        return true;
      }
    }
    if (kind === 'league') {
      const league = leagueCatalog.find(item => item.id === id);
      if (league) {
        if (league.in_standings) {
          navigateToSection('standings');
          setSelectedStandingsRegion(league.standings_group);
          setSelectedStandingsLeague(league.name);
        } else {
          navigateToSection('hub');
          setLeagueCategoryFilter(league.standings_group || getCompetitionCategory(league.name));
        }
        return true;
      }
    }
    if (notify) Alert.alert('Related content unavailable', 'Return to Featured or browse the Hub.');
    return false;
  }

  // Signed-in members see only fixtures relevant to their approved or followed
  // clubs, or a match they have marked Going. Guests retain a public preview.
  const homeGoingIds=session?.user?.id&&!isGuest?eventAvailability.filter(a=>a.user_id===session.user.id&&a.status==='going').map(a=>a.event_id):[];
  const homeClubIds=session?.user?.id&&!isGuest?myFixtureClubIds:[];
  const homeInterestedMatchIds=[...new Set([...homeGoingIds,...(session?.user?.id&&!isGuest?[...followedMatchIds]:[])])];
  const homeMatch=selectHomeFixture(clubEvents,homeClubIds,homeInterestedMatchIds,isGuest,nowMs);
  const homeHasInterests=homeClubIds.some(Boolean)||homeInterestedMatchIds.length>0;
  const homeMatchNames=homeMatch?getParticipatingClubNames(homeMatch):[];
  const dockSection=activeSection==='directory'?'my_clubs':activeSection==='settings'?'personal':activeSection;
  const sectionLoadingTitle={hub:'Matches',news:'News',standings:'Standings',directory:'Club Directory',my_clubs:'My Clubs',marketplace:'Marketplace',forums:'Discussions'}[activeSection];
  const sectionLoading=homeDataLoading&&!!sectionLoadingTitle;
  function openHomeMatch(){
    if(!homeMatch)return;
    setActiveSection('hub');
    setCreatingFixtureInHub(false);
    openMatchDetail(homeMatch);
  }

  function renderScheduleForm({ defaultHostClubId, allowClubPick, allowTrainingToggle }) {
    const dateLabel=dateTimeLabel(eventDateTime,'UTC')||'Choose date';
    const timeLabel=fixtureTime||'Choose time';
    const currentEvent=clubEvents.find(event=>event.id===editingFixtureDetails);
    const effectiveType=currentEvent?.event_type||(allowTrainingToggle?newEventType:'match');
    const primaryClubObj =
      fixtureClubIds.length > 0
        ? clubs.find((c) => c.id === fixtureClubIds[0])
        : defaultHostClubId
          ? clubs.find((c) => c.id === defaultHostClubId)
          : null;

    const host=allowClubPick?primaryClubObj:clubs.find(c=>c.id===defaultHostClubId);
    const competition=effectiveType==='match'?customCompetition.trim()||selectedCompetition:null;
    const previous=clubEvents.find(e=>e.id===editingFixtureDetails);
    const timing=scheduleTime(host,competition,previous);
    const preview=timing.instant?fixtureDisplay({event_timestamp:timing.instant,event_timezone:timing.zone},clock.zone):null;
    const choices=zoneOptions([timing.zone]);
    const defaultLabel=choices.find(zone=>zone.id===timing.zone)?.label||timing.zone;
    return (
      <View style={[styles.card, allowClubPick && styles.cardHighlight]}>
        <Text style={styles.cardTag}>
          {editingFixtureDetails ? (effectiveType==='training'?'EDIT TRAINING SESSION':'EDIT FIXTURE DETAILS') : effectiveType === 'match' ? 'CREATE FIXTURE / MATCH' : 'SCHEDULE TRAINING OR FIXTURE'}
        </Text>

        {allowTrainingToggle && (
          <View style={[styles.rolePickRow, { marginTop: 8 }]}>
            {[
              { key: 'training', label: 'Training Session' },
              { key: 'match', label: 'Match / Fixture' },
            ].map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[styles.chip, newEventType === t.key && styles.chipSelected]}
                onPress={() => setNewEventType(t.key)}
              >
                <Text style={styles.chipText}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {effectiveType === 'match' && !editingFixtureDetails && (
          <>
            <Text style={styles.label}>Scoring Format</Text>
            <View style={styles.rolePickRow}>
              {[
                { key: 'team', label: 'Team Match' },
                { key: 'individual', label: 'Individual Event' },
              ].map((fm) => (
                <TouchableOpacity
                  key={fm.key}
                  style={[styles.chip, fixtureScoreMode === fm.key && styles.chipSelected]}
                  onPress={() => setFixtureScoreMode(fm.key)}
                >
                  <Text style={styles.chipText}>{fm.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {allowClubPick && (
          <>
            <Text style={styles.label}>
              Participating Club(s) — Optional (Leave blank for Individual events)
            </Text>
            <Text style={styles.cardSub}>Select the host club first, then any participating clubs.</Text>
            <SearchPicker label="Clubs" options={clubs.map(c => ({ id: c.id, label: c.name }))} selected={fixtureClubIds} multiple
              onSelect={id => setFixtureClubIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])} />
            {fixtureClubIds.length > 0 && (
              <Text style={styles.cardSub}>
                Linked to: {fixtureClubIds.map((id) => clubs.find((c) => c.id === id)?.name).filter(Boolean).join(', ')}
              </Text>
            )}
          </>
        )}

        {effectiveType === 'match' && (
          <>
            <Text style={styles.label}>League / Competition (Alphabetical)</Text>
            <SearchPicker label="Competition" options={[...new Set([...leagueOptions, selectedCompetition])].filter(Boolean).map(name => ({ id: name, label: name }))}
              selected={customCompetition ? '' : selectedCompetition} onSelect={name => { setSelectedCompetition(name); setCustomCompetition(''); }} />
            <TextInput keyboardAppearance={mode}
              style={[styles.input, { marginTop: 6 }]}
              placeholder="Or type custom league / competition..."
              placeholderTextColor={BRAND.muted}
              value={customCompetition}
              onChangeText={setCustomCompetition}
            />
          </>
        )}

        <Text style={styles.label}>
          {effectiveType === 'training' ? 'Session Title' : 'Fixture / Event Title'}
        </Text>
        <TextInput accessibilityLabel="Fixture or session title" keyboardAppearance={mode}
          style={styles.input}
          placeholder={
            effectiveType === 'training'
              ? 'e.g. Wednesday Gate Practice'
              : 'e.g. Club A vs Club B or Regional Individual Final'
          }
          placeholderTextColor={BRAND.muted}
          value={newEventTitle}
          onChangeText={setNewEventTitle}
        />

        <SearchPicker maxOptions={35} label="Track timezone" options={[{id:'',label:'Use host or competition default'},...choices]}
          selected={fixtureZoneOverride} onSelect={zone=>{setFixtureZoneOverride(zone);setFixtureFold('');setFixtureTimingEdited(true);}} />
        {!fixtureZoneOverride&&<Text style={styles.cardSub}>{timing.needsConfirmation?'Choose a timezone · Suggested ': 'Default · '}{defaultLabel}</Text>}
        {previous?.timezone_review_reason&&<Text style={styles.cardSub}>Legacy start time needs review. Confirm the track timezone before changing the start.</Text>}
        <Text style={styles.label}>Date & Tapes-Up Time</Text>
        {Platform.OS === 'web' ? <View style={{flexDirection:'row',gap:10}}>
          <TextInput accessibilityLabel="Track date" placeholder="YYYY-MM-DD" placeholderTextColor={BRAND.muted}
            style={[styles.input,{flex:1,minWidth:0}]} value={fixtureDay} onChangeText={value=>{setFixtureDay(value);setFixtureFold('');setFixtureTimingEdited(true);}} />
          <TextInput accessibilityLabel="Track start time" placeholder="HH:MM" placeholderTextColor={BRAND.muted}
            style={[styles.input,{flex:1,minWidth:0}]} value={fixtureTime} onChangeText={value=>{setFixtureTime(value);setFixtureFold('');setFixtureTimingEdited(true);}} />
        </View> : <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            style={styles.pickerTriggerBtn}
            onPress={() => {
              setShowDatePicker(!showDatePicker);
              setShowTimePicker(false);
            }}
          >
            <Text style={styles.pickerTriggerLabel}>DATE</Text>
            <Text style={styles.pickerTriggerValue}>📅 {dateLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerTriggerBtn}
            onPress={() => {
              setShowTimePicker(!showTimePicker);
              setShowDatePicker(false);
            }}
          >
            <Text style={styles.pickerTriggerLabel}>TIME</Text>
            <Text style={styles.pickerTriggerValue}>⏰ {timeLabel}</Text>
          </TouchableOpacity>
        </View>}

        {showDatePicker && (
          <View style={styles.nativePickerBox}>
            <DateTimePicker
              value={eventDateTime||new Date()}
              timeZoneName="UTC"
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
              themeVariant={mode}
              accentColor={BRAND.orange}
              onChange={onChangeNativeDate}
            />
            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[styles.smallOrangeBtn, { marginTop: 6 }]}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.smallOrangeBtnText}>Done</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {showTimePicker && (
          <View style={styles.nativePickerBox}>
            <DateTimePicker
              value={eventDateTime||new Date()}
              timeZoneName="UTC"
              mode="time"
              is24Hour
              display="spinner"
              themeVariant={mode}
              accentColor={BRAND.orange}
              onChange={onChangeNativeTime}
            />
            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[styles.smallOrangeBtn, { marginTop: 6 }]}
                onPress={() => setShowTimePicker(false)}
              >
                <Text style={styles.smallOrangeBtnText}>Done</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {timing.candidates.length>1&&<SearchPicker label="Repeated track time" selected={fixtureFold}
          options={timing.candidates.map((instant,index)=>({id:String(+instant),label:(index===0?'First':'Second')+' occurrence · '+clockLabel(instant,timing.zone)}))}
          onSelect={setFixtureFold}/>}
        {preview ? <Text style={styles.cardSub}>Your local time · {preview.local||preview.track}</Text>
          : eventDateTime&&timing.candidates.length===0&&<Text style={styles.cardSub}>This start time does not occur in the selected timezone. Choose another time.</Text>}
        <Text style={styles.label}>Venue Address Search (Links to Native Maps)</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput accessibilityLabel="Venue" keyboardAppearance={mode}
            style={[styles.input, { flex: 1 }]}
            placeholder={primaryClubObj?.track_address || 'Enter postcode or track address...'}
            placeholderTextColor={BRAND.muted}
            value={newEventVenue}
            onChangeText={(txt) => {
              setNewEventVenue(txt);
              setSelectedVenueCoords(null);
            }}
          />
          <TouchableOpacity
            style={[styles.smallOrangeBtn, { justifyContent: 'center' }]}
            onPress={() => searchVenueAddress(newEventVenue)}
            disabled={searchingVenue}
          >
            <Text style={styles.smallOrangeBtnText}>
              {searchingVenue ? '...' : '🔍 Find'}
            </Text>
          </TouchableOpacity>
        </View>

        {venueSearchResults.length > 0 && (
          <View style={[styles.adminMemberBox, { marginTop: 8 }]}>
            <Text style={styles.cardTag}>SELECT ADDRESS MATCH</Text>
            {venueSearchResults.map((place, idx) => (
              <TouchableOpacity
                key={`${place.place_id || idx}`}
                style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: BRAND.border }}
                onPress={() => {
                  setNewEventVenue(place.display_name);
                  setSelectedVenueCoords({
                    lat: parseFloat(place.lat),
                    lng: parseFloat(place.lon),
                  });
                  setVenueSearchResults([]);
                }}
              >
                <Text style={{ color: BRAND.white, fontSize: 12 }}>📍 {place.display_name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() =>
            handleCreateEventOrFixture(
              allowClubPick ? fixtureClubIds : [defaultHostClubId],
              effectiveType
            )
          }
          disabled={creatingEvent}
        >
          {creatingEvent ? (
            <ActivityIndicator color={BRAND.white} />
          ) : (
            <Text style={styles.primaryBtnText}>
              {editingFixtureDetails ? 'Save Changes' : '+ Save ' + (effectiveType === 'match' ? 'Fixture' : 'Session')} ({dateLabel})
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  function renderHomeAnnouncements() {
    if (isGuest || !myClubAnnouncements.length) return null;

    return (
      <View>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Club Announcements</Text>
        {myClubAnnouncements.slice(0, 4).map((ann) => {
          const clubName = clubs.find((c) => c.id === ann.club_id)?.name || 'Club';
          const allowDelete = canDeleteAnnouncement(ann);

          return (
            <View key={ann.id} style={[styles.card, styles.cardHighlight]}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => jumpToClubHubById(ann.club_id)}
              >
                <View style={[styles.rowBetween,{gap:10,flexWrap:'wrap',marginBottom:10}]}>
                  <ClubBadge name={clubName} size={34} logoUrl={clubLogoUrl(ann.club_id)}/>
                  <Text style={[styles.byline,{flexGrow:1,flexShrink:1}]}>{clubName}</Text>
                  <Text style={styles.backBtnText}>Open Club →</Text>
                </View>
                <Text style={styles.cardTitle}>{ann.title}</Text>
                <Text style={[styles.postBody, { marginTop: 4, fontSize: 14 }]}>
                  {ann.body}
                </Text>
              </TouchableOpacity>

              <View
                style={[
                  styles.rowBetween,
                  {
                    marginTop: 12,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: BRAND.border,
                  },
                ]}
              >
                <TouchableOpacity
                  style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidNeutral }]}
                  onPress={() => handleDismissAnnouncement(ann.id)}
                >
                  <Text style={styles.smallOrangeBtnText}>✕ Dismiss</Text>
                </TouchableOpacity>

                {allowDelete && (
                  <TouchableOpacity
                    style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidRed }]}
                    onPress={() => confirmDeleteAnnouncement(ann)}
                  >
                    <Text style={styles.smallOrangeBtnText}>Delete</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  function renderDirectoryClubCards(directoryClubs) {
    if (!directoryClubs.length) return <Text style={styles.cardSub}>No clubs listed yet.</Text>;
    return directoryClubs.map(club => (
      <TouchableOpacity key={club.id} style={styles.card} onPress={() => {
        setRosterRoleFilter('all');
        setClubPanel(null);
    setViewingClub(club);
        fetchClubEventsAndAvailability();
      }}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <ClubBadge name={club.name} logoUrl={clubLogoUrl(club.id)} size={44} />
            <Text style={[styles.cardTitle, { flex: 1 }]}>{club.name}</Text>
          </View>
          <Text style={styles.backBtnText}>Open Club Hub →</Text>
        </View>
        {!!club.track_address && <Text style={styles.cardSub}>{club.track_address}</Text>}
      </TouchableOpacity>
    ));
  }

  function renderScorekeepers(fixture) {
    return canDelegateScorekeeper(fixture) && (
                    <View style={[styles.adminMemberBox, { marginTop: 12 }]}>
                      <Text style={styles.cardTag}>DELEGATE LIVE SCOREKEEPER (EXACT NAME)</Text>
                      <Text style={[styles.cardSub, { marginBottom: 8 }]}>
                        Type the exact full name of a registered user (e.g. Fred Bloggs) to let them update live scores on your behalf.
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TextInput keyboardAppearance={mode}
                          style={[styles.input, { flex: 1 }]}
                          placeholder="e.g. Fred Bloggs"
                          placeholderTextColor={BRAND.muted}
                          value={scorekeeperSearchInput}
                          onChangeText={setScorekeeperSearchInput}
                        />
                        <TouchableOpacity
                          style={[styles.smallOrangeBtn, { justifyContent: 'center' }]}
                          onPress={handleAddDelegatedScorekeeper}
                        >
                          <Text style={styles.smallOrangeBtnText}>Authorise</Text>
                        </TouchableOpacity>
                      </View>

                      {(fixture.scorekeeper_ids || []).length > 0 && (
                        <View style={{ marginTop: 8 }}>
                          {(fixture.scorekeeper_ids || []).map((kId) => {
                            const kName = allProfiles.find((p) => p.id === kId)?.full_name || 'Assigned User';
                            return (
                              <View key={kId} style={[styles.rowBetween, { marginTop: 4 }]}>
                                <Text style={{ color: BRAND.green, fontSize: 12, fontWeight: '700' }}>
                                  ✓ {kName}
                                </Text>
                                <TouchableOpacity onPress={() => handleRemoveDelegatedScorekeeper(kId)}>
                                  <Text style={{ color: BRAND.red, fontSize: 12, fontWeight: '700' }}>Remove</Text>
                                </TouchableOpacity>
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
  }

  function renderClubHubView(backLabel) {
    const member=isApprovedMemberOfClub(viewingClub.id);
    const clubDiscussion=channels.find(channel=>channel.club_id===viewingClub.id && canAccessChannel(channel));
    const announcements=myClubAnnouncements.filter(item=>item.club_id===viewingClub.id);
    const requests=pendingJoinRequests.filter(item=>item.club_id===viewingClub.id);
    const sessions=clubEvents.filter(event=>eventInvolvesClub(event,viewingClub.id) && isUpcomingFixture(event,nowMs));
    const awaiting=event=>!!event.notification_sent_at && !eventAvailability.some(response=>response.event_id===event.id && response.user_id===activeUserId);
    const photos=clubEvents.filter(event=>event.event_type==='match' && eventInvolvesClub(event,viewingClub.id) && event.scoresheet_urls?.length);
    const panels=[
      ['Club information','Track, club officials and contact details',0,true],
      ['Announcements','Updates for your club roles',announcements.length,member],
      ['Training sessions','Upcoming training and responses',sessions.filter(event=>event.event_type==='training'&&awaiting(event)).length,member],
      ['Fixtures','Upcoming and live matches',0,true],
      ['Availability','Respond to outstanding requests',sessions.filter(awaiting).length,member],
      ['Members','Approved club roster',0,member&&adult],
      ['Club discussions','Private club conversations',0,!!clubDiscussion&&forumOpen],
      ['Photos','Match photos and scoresheets',0,!!photos.length],
      ['Membership requests','Review applications',requests.length,canManageMemberships(viewingClub.id)],
      ['Club management','Manage this club',0,canOpenClubAdmin(viewingClub.id)],
    ];
    const secretaries = getClubLeaders(viewingClub.id, 'club_secretary');
    const managers = getClubLeaders(viewingClub.id, 'manager');
    const approvedClubMembers = allUserRoles.filter(
      (ur) => ur.club_id === viewingClub.id && ur.status === 'approved'
    );
    const filteredRosterMembers =
      rosterRoleFilter === 'all'
        ? approvedClubMembers
        : approvedClubMembers.filter((m) => (m.roles || []).includes(rosterRoleFilter));

    const upcomingClubSessions = sessions.filter(event=>clubPanel==='Training sessions' ? event.event_type==='training' :
      clubPanel==='Availability' && awaiting(event));

    return (
      <View>
        <TouchableOpacity style={styles.backBtn} onPress={() => {if (clubPanel) setClubPanel(null); else setViewingClub(null);}}>
          <Text style={styles.backBtnText}>{clubPanel?'← Club Hub':backLabel}</Text>
        </TouchableOpacity>

        <View style={[styles.card,styles.featureCard,styles.rowBetween,{gap:12,flexWrap:'wrap'}]}>
          <View style={{flexGrow:1,flexBasis:210,flexDirection:'row',alignItems:'center',gap:12}}><ClubBadge name={viewingClub.name} logoUrl={clubLogoUrl(viewingClub.id)} size={64}/><Text accessibilityRole="header" style={[styles.sectionTitle,{marginBottom:0,flex:1}]}>{viewingClub.name}</Text></View>
          {canOpenClubAdmin(viewingClub.id) && (
            <TouchableOpacity
              style={styles.smallOrangeBtn}
              onPress={() => openManageClubPanel(viewingClub)}
            >
              <Text style={styles.smallOrangeBtnText}>Manage</Text>
            </TouchableOpacity>
          )}
        </View>

        {!clubPanel && panels.filter(panel=>panel[3]).map(([name,description,count])=><TouchableOpacity key={name}
          accessibilityRole="button" style={styles.card} onPress={()=>{
            if (name==='Club discussions') {navigateToSection('forums');void openChannel(clubDiscussion);}
            else if (name==='Club management') openManageClubPanel(viewingClub);
            else if (name==='Membership requests') {openManageClubPanel(viewingClub);setClubTask('Membership requests');}
            else {setClubPanel(name);mainScroll.current?.scrollTo({y:0,animated:false});}
          }}>
          <Text style={styles.cardTitle}>{name}{count>0 && <Text style={{color:BRAND.red}}> · {count} pending</Text>}</Text>
          <Text style={styles.cardSub}>{description}</Text>
        </TouchableOpacity>)}
        {clubPanel==='Announcements' && member && (announcements.length ? announcements.map(item=><View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.postBody}>{item.body}</Text>
          <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>handleDismissAnnouncement(item.id)}>
            <Text style={styles.backBtnText}>Mark as read</Text>
          </TouchableOpacity>
        </View>) : <Text style={styles.cardSub}>No unread club announcements.</Text>)}
        {['Fixtures','Photos'].includes(clubPanel) && (clubPanel==='Photos'?photos:sessions.filter(event=>event.event_type==='match')).map(event=><FixtureCard
          key={event.id} viewerZone={clock.zone} match={event} names={getParticipatingClubNames(event)} logos={getParticipatingClubLogos(event)}
          onOpen={()=>{navigateToSection('hub');openMatchDetail(event);}}
          onShare={()=>handleShareLink(event.title,fixtureShareTime(event),`match/${event.id}`)}/>)}
        {clubPanel==='Club information' && <View style={styles.card}>
          {isGlobalAdmin&&!isGuest&&<View style={{marginBottom:15}}><Text style={styles.cardTag}>CLUB BRANDING</Text><Text style={styles.cardSub}>Approved public club logo (PNG, JPEG or WebP, up to 512 KB).</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:10}}><TouchableOpacity disabled={logoBusy} style={styles.smallOrangeBtn} onPress={()=>confirmClubLogo(viewingClub)}><Text style={styles.smallOrangeBtnText}>{logoBusy?'Working…':clubLogoPaths[viewingClub.id]?'Replace logo':'Upload logo'}</Text></TouchableOpacity>{!!clubLogoPaths[viewingClub.id]&&<TouchableOpacity disabled={logoBusy} style={styles.chip} onPress={()=>confirmClubLogo(viewingClub,true)}><Text style={styles.chipText}>Remove logo</Text></TouchableOpacity>}</View></View>}
          <Text style={styles.cardTag}>{viewingClub.region.toUpperCase()} • TRACK VENUE</Text>
          <TouchableOpacity onPress={() => openExternalMapDirections(viewingClub.track_address)}>
            <Text style={styles.contactLinkText}>📍 {viewingClub.track_address} (Open in Maps →)</Text>
          </TouchableOpacity>

          <View style={styles.secretaryBox}>
            <Text style={styles.cardTag}>CLUB SECRETARY</Text>
            <Text style={styles.membershipClub}>
              {secretaries.length > 0 ? secretaries.join(' & ') : 'Unassigned'}
            </Text>
            {viewingClub.secretary_contact ? (
              <TouchableOpacity
                onPress={() => {
                  const val = viewingClub.secretary_contact.trim();
                  if (val.includes('@')) Linking.openURL(`mailto:${val}`).catch(() => {});
                }}
              >
                <Text style={styles.contactLinkText}>✉️ {viewingClub.secretary_contact}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.cardSub}>No public contact detail listed</Text>
            )}

            <Text style={[styles.cardTag, { marginTop: 12 }]}>TEAM MANAGER(S)</Text>
            <Text style={styles.membershipClub}>
              {managers.length > 0 ? managers.join(', ') : 'Unassigned'}
            </Text>
          </View>
        </View>}

        {!clubPanel && !isGuest && !isApprovedMemberOfClub(viewingClub.id) && (
          <TouchableOpacity
            style={[styles.manageClubBtn, { marginBottom: 14 }]}
            onPress={() => toggleFollowClub(viewingClub.id)}
          >
            <Text style={styles.manageClubBtnText}>
              {followedClubIds.includes(viewingClub.id)
                ? '★ Following (tap to unfollow)'
                : '☆ Follow this club for My Clubs fixtures'}
            </Text>
          </TouchableOpacity>
        )}

        {!clubPanel && !member && (
          <View style={styles.card}>
            <Text style={styles.cardTag}>PRIVATE CLUB AREA</Text>
            <Text style={styles.cardTitle}>Members-Only Sessions, Roster & Availability</Text>
            <Text style={styles.cardSub}>
              Upcoming sessions, availability calls, and the full team roster are restricted to approved {viewingClub.name} members.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={
                isGuest
                  ? handleSignOut
                  : () => {
                      setActiveSection('settings');
                      setSettingsSubPage('profile');
                    }
              }
            >
              <Text style={styles.primaryBtnText}>
                {isGuest ? 'Sign In / Register to Join' : 'Request to Join in Profile →'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        {member && ['Training sessions','Availability'].includes(clubPanel) && (
          <View>
            <Text style={styles.sectionTitle} accessibilityRole="header">{clubPanel}</Text>
            {upcomingClubSessions.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardSub}>No upcoming sessions or fixtures linked yet.</Text>
              </View>
            ) : (
              upcomingClubSessions.map((ev) => {
                const responses = eventAvailability.filter((a) => a.event_id === ev.id);
                const goingList = responses.filter((r) => r.status === 'going');
                const notGoingList = responses.filter((r) => r.status === 'not_going');
                const myResp = responses.find((r) => r.user_id === session?.user?.id)?.status;
                const goingNames = goingList
                  .map((r) => allProfiles.find((p) => p.id === r.user_id)?.full_name || 'Rider')
                  .join(', ');
                const notGoingNames = notGoingList
                  .map((r) => allProfiles.find((p) => p.id === r.user_id)?.full_name || 'Rider')
                  .join(', ');

                return (
                  <View key={ev.id} style={styles.card}>
                    <Text style={styles.cardTag}>
                      {ev.event_type === 'training'
                        ? 'TRAINING SESSION'
                        : (ev.competition || 'MATCH / FIXTURE').toUpperCase()}{' '}
- {fixtureDisplay(ev,clock.zone).compact}
                    </Text>
                    <Text style={styles.cardTitle}>{ev.title}</Text>
                    {ev.venue ? <Text style={styles.cardSub}>{ev.venue}</Text> : null}

                    <View style={[styles.rolePickRow, { marginTop: 12 }]}>
                      <TouchableOpacity
                        style={[styles.availChoiceBtn, myResp === 'going' && styles.availGoingActive]}
                        disabled={savingAvailability.includes(ev.id)}
                        accessibilityRole="button" accessibilityState={{disabled:savingAvailability.includes(ev.id),selected:myResp==='going'}}
                        onPress={() => setRiderAvailability(ev.id, 'going')}
                      >
                        <Text style={styles.chipText}>{myResp === 'going' ? '✓ GOING' : 'GOING'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.availChoiceBtn, myResp === 'not_going' && styles.availNotGoingActive]}
                        disabled={savingAvailability.includes(ev.id)}
                        accessibilityRole="button" accessibilityState={{disabled:savingAvailability.includes(ev.id),selected:myResp==='not_going'}}
                        onPress={() => setRiderAvailability(ev.id, 'not_going')}
                      >
                        <Text style={styles.chipText}>
                          {myResp === 'not_going' ? '✕ NOT GOING' : 'NOT GOING'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {canReadClubAttendance(viewingClub.id)&&<View style={[styles.adminMemberBox, { marginTop: 12, marginBottom: 0 }]}>
                      <Text style={{ color: BRAND.green, fontSize: 12, fontWeight: '700' }}>
                        Teammates Going ({goingList.length}): {goingNames || 'None yet'}
                      </Text>
                      <Text style={{ color: BRAND.red, fontSize: 12, fontWeight: '700', marginTop: 4 }}>
                        Not Going ({notGoingList.length}): {notGoingNames || 'None yet'}
                      </Text>
                    </View>}
                  </View>
                );
              })
            )}

          </View>
        )}
        {member && clubPanel==='Members' && <View>
            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>
              Team Roster ({approvedClubMembers.length})
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {ROSTER_ROLE_TABS.map((tab) => {
                const count =
                  tab.key === 'all'
                    ? approvedClubMembers.length
                    : approvedClubMembers.filter((m) => (m.roles || []).includes(tab.key)).length;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.chip, rosterRoleFilter === tab.key && styles.chipSelected]}
                    onPress={() => setRosterRoleFilter(tab.key)}
                  >
                    <Text style={styles.chipText}>
                      {tab.label} ({count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.card}>
              {filteredRosterMembers.length === 0 ? (
                <Text style={styles.cardSub}>No members with this role tag.</Text>
              ) : (
                filteredRosterMembers.map((memberRow) => {
                  const prof = allProfiles.find((p) => p.id === memberRow.user_id);
                  const memberRoles = (memberRow.roles || []).filter((r) => r !== 'admin');
                  return (
                    <View key={memberRow.id} style={styles.membershipRow}>
                      <Text style={styles.membershipClub}>{prof?.full_name || 'Member'}</Text>
                      <View style={styles.badgeContainer}>
                        {memberRoles.map((r) => (
                          <View key={r} style={styles.miniBadge}>
                            <Text style={styles.miniBadgeText}>{r.replace('_', ' ').toUpperCase()}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        }
      </View>
    );
  }

  function renderManageClubView() {
    if(!canOpenClubAdmin(managingClub.id))return <View style={styles.card}><Text style={styles.cardSub}>You no longer have access to this club admin screen.</Text><TouchableOpacity onPress={()=>setManagingClub(null)}><Text style={styles.backBtnText}>Back to club</Text></TouchableOpacity></View>;
    const linkedClubEvents = filterClubEvents(clubEvents.filter(ev=>eventInvolvesClub(ev,managingClub.id) &&
      ev.event_type===(clubTask==='Training and availability'?'training':'match')),clubEventPeriod,clubEventSearch,nowMs);
    const sentClubAnnouncements = clubAnnouncements.filter((a) => a.club_id === managingClub.id);
    const clubMembers=new Set(allUserRoles.filter(row=>row.club_id===managingClub.id&&row.status==='approved').map(row=>row.user_id));

    const id=managingClub.id;
    const members=canManageMemberships(id);
    const schedule=canScheduleForClub(id);
    const alerts=canSendClubNotifications(id);
    const tasks=[
      ['Club information','Contact details, branding and track timezone',canManageClub(id)||hasGrant('manage_clubs',id)],
      ['Membership requests',(pendingJoinRequestsByClub.get(id)||0)+' pending',members],
      ['Members and roles','Search members and change roles',members],
      ['Membership history','Review recorded membership changes',members],
      ['Schedule','Create a training session or fixture',schedule],
      ['Fixtures and scorekeepers','Edit matches and review availability',schedule||alerts],
      ['Training and availability','Review responses and send availability alerts',schedule||alerts],
      ['Announcements','Send targeted notices and review sent messages',alerts],
    ].filter(task=>task[2]);
    const chooseTask=task=>{setClubTask(task);setClubEventSearch('');setEditingFixtureDetails(null);mainScroll.current?.scrollTo({y:0,animated:false});};
    if(!tasks.some(([name])=>name===clubTask)) return <View>
      <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setManagingClub(null)}><Text style={styles.backBtnText}>← Back to club</Text></TouchableOpacity>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Manage {managingClub.name}</Text>
      {tasks.map(([name,hint])=><TouchableOpacity accessibilityRole="button" key={name} style={styles.card} onPress={()=>chooseTask(name)}>
        <Text style={styles.cardTitle}>{name} →</Text><Text style={styles.cardSub}>{hint}</Text>
      </TouchableOpacity>)}
    </View>;
    return (
      <View>
        <TouchableOpacity style={styles.backBtn} accessibilityRole="button" onPress={() => chooseTask('')}>
          <Text style={styles.backBtnText}>← Manage {managingClub.name}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle} accessibilityRole="header">{clubTask}</Text>

        {clubTask==='Announcements' && canSendClubNotifications(managingClub.id) && <View style={styles.card}>
          <Text style={styles.cardTag}>📣 SEND ANNOUNCEMENT TO CLUB ROLES</Text>
          <View style={styles.rolePickRow}>
            {ANNOUNCEMENT_TARGET_ROLES.map((t) => {
              const active = annTargetRoles.includes(t.key);
              return (
                <TouchableOpacity
                  key={t.key}
                  style={[styles.chip, active && styles.chipSelected, { marginBottom: 4 }]}
                  onPress={() => toggleAnnouncementTargetRole(t.key)}
                >
                  <Text style={styles.chipText}>{active ? `✓ ${t.label}` : `+ ${t.label}`}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Headline</Text>
          <TextInput accessibilityLabel="Announcement headline" keyboardAppearance={mode}
            style={styles.input}
            placeholder="e.g. Track Working Party This Saturday"
            placeholderTextColor={BRAND.muted}
            value={annTitle}
            onChangeText={setAnnTitle}
          />

          <Text style={styles.label}>Message</Text>
          <TextInput accessibilityLabel="Announcement message" keyboardAppearance={mode}
            style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            placeholder="Write your announcement..."
            placeholderTextColor={BRAND.muted}
            multiline
            value={annBody}
            onChangeText={setAnnBody}
          />

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleSendClubAnnouncement}
            disabled={sendingAnnouncement}
          >
            {sendingAnnouncement ? (
              <ActivityIndicator color={BRAND.white} />
            ) : (
              <Text style={styles.primaryBtnText}>📣 Send Role Announcement</Text>
            )}
          </TouchableOpacity>
        </View>}

        {clubTask==='Announcements' && canSendClubNotifications(managingClub.id) && sentClubAnnouncements.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTag}>
              ACTIVE CLUB ANNOUNCEMENTS ({sentClubAnnouncements.length})
            </Text>
            {sentClubAnnouncements.map((ann) => (
              <View key={ann.id} style={styles.adminMemberBox}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.membershipClub, { flex: 1, paddingRight: 8 }]}>
                    {ann.title}
                  </Text>
                  {canDeleteAnnouncement(ann) && (
                    <TouchableOpacity
                      style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidRed }]}
                      onPress={() => confirmDeleteAnnouncement(ann)}
                    >
                      <Text style={styles.smallOrangeBtnText}>Delete</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.cardSub, { marginTop: 4 }]}>{ann.body}</Text>
              </View>
            ))}
          </View>
        )}

        {clubTask==='Schedule' && canScheduleForClub(managingClub.id) && renderScheduleForm({
          defaultHostClubId: managingClub.id,
          allowClubPick: false,
          allowTrainingToggle: true,
        })}

        {clubTask==='Club information' && isGlobalAdmin && <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={()=>confirmClubLogo(managingClub)}>
          <Text style={styles.cardTitle}>{clubLogoPaths[id]?'Replace club logo':'Upload club logo'}</Text></TouchableOpacity>}
        {clubTask==='Club information' && (isClubSecretary(managingClub.id)||hasGrant('manage_clubs',managingClub.id)) && (
          <View style={styles.card}>
            <Text style={styles.cardTag}>PUBLIC CLUB SECRETARY CONTACT</Text>
            <TextInput keyboardAppearance={mode}
              style={styles.input}
              placeholder="e.g. secretary@club.co.uk"
              placeholderTextColor={BRAND.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={editSecretaryContact}
              onChangeText={setEditSecretaryContact}
            />
            <TouchableOpacity
              style={[styles.smallOrangeBtn, { alignSelf: 'flex-start', marginTop: 10 }]}
              onPress={handleSaveSecretaryContact}
              disabled={savingContact}
            >
              <Text style={styles.smallOrangeBtnText}>
                {savingContact ? 'Saving...' : 'Save Contact Details'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {clubTask==='Club information' && (canManageClub(managingClub.id)||hasGrant('manage_clubs',managingClub.id)) ? <View style={styles.card}>
          <SearchPicker maxOptions={35} label="Host track timezone" selected={managingClub.track_timezone||''}
            options={[{id:'',label:'Use competition default'},...zoneOptions([managingClub.track_timezone])]}
            onSelect={zone=>saveTimezone('clubs',managingClub.id,zone)}/>
        </View> : null}

        {['Training and availability','Fixtures and scorekeepers'].includes(clubTask)&&<View style={styles.card}>
          <Text style={styles.cardTag}>AVAILABILITY</Text>
          <TextInput accessibilityLabel="Search club events" value={clubEventSearch} onChangeText={setClubEventSearch}
            style={styles.input} placeholder="Search title, venue or competition" placeholderTextColor={BRAND.muted}/>
          <View style={styles.rolePickRow}>
            {[['upcoming','Upcoming'],['past','Past'],['all','All dates']].map(([key,label])=>
              <ClubAdminButton key={key} active={clubEventPeriod===key} onPress={()=>setClubEventPeriod(key)}>{label}</ClubAdminButton>)}
            <ClubAdminButton onPress={fetchClubEventsAndAvailability}>Refresh events</ClubAdminButton>
          </View>
          {linkedClubEvents.length === 0 ? (
            <Text style={styles.cardSub}>No sessions or fixtures match these filters.</Text>
          ) : (
            linkedClubEvents.map((ev) => {
              const responses = eventAvailability.filter(a=>a.event_id===ev.id&&clubMembers.has(a.user_id));
              const goingList = responses.filter((r) => r.status === 'going');
              const notGoingList = responses.filter((r) => r.status === 'not_going');
              const goingNames = goingList
                .map((r) => allProfiles.find((p) => p.id === r.user_id)?.full_name || 'Rider')
                .join(', ');
              const notGoingNames = notGoingList
                .map((r) => allProfiles.find((p) => p.id === r.user_id)?.full_name || 'Rider')
                .join(', ');

              return (
                <View key={ev.id} style={styles.adminMemberBox}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTag}>
                      {ev.event_type === 'training' ? 'TRAINING' : (ev.competition || 'FIXTURE').toUpperCase()} • {fixtureDisplay(ev,clock.zone).compact}
                    </Text>
                    {ev.notification_sent_at && <Text style={styles.statusText}>Availability open ✓</Text>}
                  </View>
                  <Text style={styles.membershipClub}>{ev.title}</Text>
                  {canReadClubAttendance(id) ? <>
                    <Text style={styles.cardSub}>Going ({goingList.length}) · {goingNames || 'None recorded'}</Text>
                    <Text style={styles.cardSub}>Not going ({notGoingList.length}) · {notGoingNames || 'None recorded'}</Text>
                    <Text style={styles.cardSub}>Current members of {managingClub.name}</Text>
                  </> : <Text style={styles.cardSub}>Named replies are available to the club’s authorised roster leaders.</Text>}
                  {ev.event_type==='training'&&ev.club_id===id&&canEditFixtureDetails(ev)&&<>
                    <ClubAdminButton disabled={creatingEvent}
                      onPress={()=>editingFixtureDetails===ev.id?setEditingFixtureDetails(null):beginEditFixture(ev)}>
                      {editingFixtureDetails===ev.id?'Close training editor':'Edit training session'}
                    </ClubAdminButton>
                    {editingFixtureDetails===ev.id&&renderScheduleForm({
                      defaultHostClubId:id,allowClubPick:false,allowTrainingToggle:false,
                    })}
                  </>}
                  {ev.event_type==='match' && canEditFixtureDetails(ev) && <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
                    onPress={()=>{navigateToSection('hub');setViewingMatchId(ev.id);beginEditFixture(ev);}}>
                    <Text style={styles.backBtnText}>Edit fixture and scorekeepers →</Text></TouchableOpacity>}
                  {canSendClubNotifications(managingClub.id)&&Date.parse(ev.event_timestamp)>=nowMs&&<TouchableOpacity
                    style={[styles.manageClubBtn, { marginTop: 10 }]}
                    onPress={() => sendAvailabilityNotification(ev, managingClub.id)}
                  >
                    <Text style={styles.manageClubBtnText}>
                      📣 Open Availability & Alert This Club
                    </Text>
                  </TouchableOpacity>}
                </View>
              );
            })
          )}
        </View>}

        {['Members and roles','Membership requests','Membership history'].includes(clubTask)&&members&&
          <MembershipPanel key={id+':'+clubTask+':'+activeUserId} club={id} task={clubTask} userId={activeUserId}
            refreshToken={membershipRefresh} busyId={membershipBusyId} roleOptions={optionsForMembership}
            canRemove={canRemoveClubMember} onChange={editClubMembership} zone={clock.zone}/>}

      </View>
    );
  }

  // Keep the existing editors mounted on refresh. Only read-only detail routes
  // participate in edge navigation. Never infer permission from a saved position.
  const clubSection=activeSection==='my_clubs'||activeSection==='directory';
  const inMatch=activeSection==='hub'&&!!activeViewingMatch;
  const inListing=activeSection==='marketplace'&&!!selectedListing;
  const inForum=activeSection==='forums'&&!!selectedChannel;
  const inClub=clubSection&&!!viewingClub&&!managingClub;
  const inSettings=activeSection==='settings'&&settingsSubPage!=='menu';
  const detail=inMatch||inListing||inForum||inClub||inSettings||
    (activeSection==='hub'&&!!viewingChampionshipId);
  const blocked=!!(keyboardVisible||drawerOpen||reportTarget||managingClub||
    (activeSection==='hub'&&(editingFixtureDetails||creatingFixtureInHub||editingMatchReport))||
    (activeSection==='marketplace'&&(editingListing||creatingListing||sendingListingComment||savingListingContact))||
    (activeSection==='forums'&&(sendingReply||creatingThread))||
    (inSettings&&['help','profile'].includes(settingsSubPage)));
  function backFromMatch(){
    setViewingMatchId(null);
    setEditingMatchReport(false);
    setEditingFixtureDetails(null);
    if(personalMatchOrigin.current===viewingMatchId)navigateToSection('personal');
  }
  function exitListing(){
    if(sendingListingComment||savingListingContact)return;
    if(newListingComment.trim()||contactDraft!==(listingContact?.contact||'')){
      Alert.alert('Leave this listing?', 'Your unsaved changes will be discarded.',[
        {text:'Keep editing',style:'cancel'},{text:'Discard',style:'destructive',onPress:closeListingDetail}
      ]);
    }else closeListingDetail();
  }
  function exitThread(){
    if(sendingReply)return;
    if(!replyText.trim())return closeDiscussionThread();
    Alert.alert('Discard this reply?', 'Your reply has not been sent.',[
      {text:'Keep writing',style:'cancel'},{text:'Discard',style:'destructive',onPress:()=>{setReplyText('');closeDiscussionThread();}}
    ]);
  }
  function backAction(){
    if(!session&&!isGuest)return false;
    if(keyboardVisible){Keyboard.dismiss();return true;}
    if(blocked)return false;
    if(inMatch)backFromMatch();
    else if(activeSection==='hub'&&viewingChampionshipId)closeChampionship();
    else if(inListing)exitListing();
    else if(inForum&&selectedThread)exitThread();
    else if(inForum&&!newThreadTitle&&!newThreadFirstPost)navigateToSection('forums');
    else if(inClub){if(clubPanel)setClubPanel(null);else setViewingClub(null);}
    else if(activeSection==='directory'&&selectedClubRegion)setSelectedClubRegion(null);
    else if(activeSection==='directory'&&selectedCountry)setSelectedCountry(null);
    else if(inSettings)setSettingsSubPage('menu');
    else return false;
    return true;
  }
  const clubPath=[selectedCountry,selectedClubRegion,viewingClub?.id,clubPanel,managingClub?.id];
  const path=sectionPath(activeSection,{
    hub:[viewingChampionshipId,activeViewingMatch?.id],forums:[selectedChannel?.id,selectedThread?.id],
    marketplace:[selectedListing?.id],settings:[settingsSubPage],directory:clubPath,my_clubs:clubPath,
  });
  const motionProps=useSectionMotion({path,root:!detail,scroll:mainScroll,motion:pageMotion,reduced:reduceMotion,
    back:backAction,allowGesture:!blocked&&(detail||activeSection==='directory'),
    adminOffsetRef:activeSection==='admin'?adminScrollOffset:null});

  // --- LOGIN / SIGNUP SCREEN ---
  if (!session && !isGuest) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <StatusBar barStyle={mode==='light'?'dark-content':'light-content'} backgroundColor={BRAND.bg} />
        <ScrollView
          contentContainerStyle={styles.authContainer}
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          keyboardShouldPersistTaps="handled"
        >
          <AuthBrand />
          <View style={{marginBottom:16}}><AppearancePicker /></View>

          {legalView ? (
            <View style={styles.card}>
              <TouchableOpacity style={styles.backBtn} onPress={() => setLegalView(null)}>
                <Text style={styles.backBtnText}>← Back</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">{legalView === 'terms' ? 'Terms of Use' : 'Privacy Notice'}</Text>
              <LegalText sections={legalView === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS} />
            </View>
          ) : authMode === 'reset_request' || authMode === 'reset_code' ? (
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.cardTitle}>Reset password</Text>
              {authMode === 'reset_request' ? (
                <>
                  <Text style={[styles.cardSub, { marginTop: 6 }]}>
                    Enter your email and we will send you a code.
                  </Text>
                  <Text style={styles.label}>Email</Text>
                  <TextInput accessibilityLabel="Email address" autoComplete="email" autoCorrect={false} returnKeyType={authMode==='reset_request'?'done':'next'} onSubmitEditing={()=>{if(authMode!=='reset_request')signInPassword.current?.focus();}} keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="rider@example.co.uk"
                    placeholderTextColor={BRAND.muted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                  />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleRequestPasswordReset} disabled={loading}>
                    {loading ? (
                      <ActivityIndicator color={BRAND.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>Send Code</Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={[styles.cardSub, { marginTop: 6 }]}>
                    Enter the code from your email and choose a new password.
                  </Text>
                  <Text style={styles.label}>Code</Text>
                  <TextInput accessibilityLabel="Code from your email" textContentType="oneTimeCode" keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="Code from email"
                    placeholderTextColor={BRAND.muted}
                    autoCapitalize="none"
                    keyboardType="number-pad"
                    value={resetCode}
                    onChangeText={setResetCode}
                  />
                  <Text style={styles.label}>New password (8+ characters)</Text>
                  <TextInput accessibilityLabel="New password" autoComplete="new-password" keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor={BRAND.muted}
                    secureTextEntry
                    value={newPassword}
                    onChangeText={setNewPassword}
                  />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmPasswordReset} disabled={loading}>
                    {loading ? (
                      <ActivityIndicator color={BRAND.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>Set New Password</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity style={styles.guestBtn} onPress={() => setAuthMode('login')}>
                <Text style={styles.guestBtnText}>← Back to Sign In</Text>
              </TouchableOpacity>
            </View>
          ) : (
          <View style={styles.card}>
            <Text accessibilityRole="header" style={[styles.sectionTitle,{marginBottom:5}]}>{authMode==='signup'?'Join the Hub':'Welcome back'}</Text>
            <Text style={[styles.cardSub,{marginBottom:15}]}>{authMode==='signup'?'Create a free account and connect with your clubs.':'Sign in to follow fixtures, manage your clubs and join the community.'}</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                accessibilityRole="button" accessibilityState={{selected:authMode==='login'}}
                style={[styles.toggleBtn, authMode === 'login' && styles.toggleBtnActive]}
                onPress={() => setAuthMode('login')}
              >
                <Text style={styles.toggleText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button" accessibilityState={{selected:authMode==='signup'}}
                style={[styles.toggleBtn, authMode === 'signup' && styles.toggleBtnActive]}
                onPress={() => {setAgeBand(null);setAcceptedTerms(false);setAuthMode('signup');}}
              >
                <Text style={styles.toggleText}>Create Account</Text>
              </TouchableOpacity>
            </View>

            {authMode === 'signup' && (
              <>
                <Text style={styles.label}>Full Name</Text>
                <TextInput accessibilityLabel="Full name" autoComplete="name" keyboardAppearance={mode}
                  style={styles.input}
                  placeholder="e.g. Fred Bloggs"
                  placeholderTextColor={BRAND.muted}
                  value={fullName}
                  onChangeText={setFullName}
                />

                <Text style={styles.label}>Your Role(s)</Text>
                <View style={styles.rolePickRow}>
                  {['spectator', 'rider', 'volunteer'].map((r) => (
                    <TouchableOpacity
                      key={r}
                      accessibilityRole="checkbox" accessibilityState={{checked:selectedRoles.includes(r)}}
                      style={[styles.chip, selectedRoles.includes(r) && styles.chipSelected]}
                      onPress={() =>
                        setSelectedRoles((prev) =>
                          prev.includes(r)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== r)
                              : prev
                            : [...prev, r]
                        )
                      }
                    >
                      <Text style={styles.chipText}>{selectedRoles.includes(r)?'✓ ':''}{r.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.label}>Club(s) / Squads (Optional)</Text>
                <SearchPicker label="Clubs / squads" options={clubs.map(c=>({id:c.id,label:c.name}))} selected={selectedClubIds} multiple
                  onSelect={id=>setSelectedClubIds(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id])} />
              </>
            )}

            <Text style={styles.label}>Email</Text>
            <TextInput accessibilityLabel="Email address" autoComplete="email" autoCorrect={false} returnKeyType={authMode==='reset_request'?'done':'next'} onSubmitEditing={()=>{if(authMode!=='reset_request')signInPassword.current?.focus();}} keyboardAppearance={mode}
              style={styles.input}
              placeholder="rider@example.co.uk"
              placeholderTextColor={BRAND.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput accessibilityLabel="Password" ref={signInPassword} autoComplete={authMode==='signup'?'new-password':'current-password'} returnKeyType={authMode==='login'?'go':'done'} onSubmitEditing={authMode==='login'&&!loading?handleAuth:undefined} keyboardAppearance={mode}
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={BRAND.muted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            {authMode === 'login' && (
              <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
                onPress={() => {Keyboard.dismiss();setAuthMode('reset_request');}}>
                <Text style={styles.backBtnText}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {authMode === 'signup' && (
              <View style={{ marginTop: 14 }}>
                <Registration value={ageBand} change={setAgeBand}/>
                <TouchableOpacity
                  accessibilityRole="checkbox" accessibilityState={{checked:acceptedTerms}}
                  style={{flexDirection:'row',alignItems:'center',minHeight:minimumTouchTarget}}
                  onPress={() => setAcceptedTerms((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: BRAND.orange,
                      backgroundColor: acceptedTerms ? BRAND.solidOrange : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}
                  >
                    {acceptedTerms && <Text style={{ color: BRAND.onSolid, fontWeight: '900' }}>✓</Text>}
                  </View>
                  <Text style={[styles.cardSub, { flex: 1, marginTop: 0 }]}>
                    I agree to the Terms of Use and Privacy Notice
                  </Text>
                </TouchableOpacity>
                <View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:8}}>
                  <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={() => setLegalView('terms')}>
                    <Text style={styles.backBtnText}>Read Terms</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={() => setLegalView('privacy')}>
                    <Text style={styles.backBtnText}>Read Privacy Notice</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:loading,busy:loading}}
              accessibilityLabel={authMode==='login'?'Sign in':'Register'} style={styles.primaryBtn} onPress={handleAuth} disabled={loading}>
              {loading ? (
                <ActivityIndicator color={BRAND.white} />
              ) : (
                <Text style={styles.primaryBtnText}>{authMode === 'login' ? 'Sign In' : 'Register'}</Text>
              )}
            </TouchableOpacity>
          </View>
          )}

          <Support/>
          <Text style={styles.cardSub}>Owner acceptance · Isolated Phase 3 · Remote push off</Text>
          <TouchableOpacity accessibilityRole="button" style={styles.guestBtn} onPress={() => setIsGuest(true)}>
            <Text style={styles.guestBtnText}>Continue as Guest (Read-Only) →</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // --- MAIN APP SHELL ---
  return (
    <View style={[styles.container, { paddingBottom: keyboardVisible?0:insets.bottom }]}>
      <StatusBar barStyle={mode==='light'?'dark-content':'light-content'} backgroundColor={BRAND.bg} />

      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
        <View style={{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:compactHeader?6:12}}>
          <TouchableOpacity style={styles.menuBtn} onPress={openDrawer} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Open all sections" accessibilityState={{expanded:drawerOpen}}>
            <HubIcon name="menu" color={BRAND.white} />
          </TouchableOpacity>
          <View style={styles.headerBrand}>
            <Text style={[styles.headerLogo,compactHeader&&{fontSize:18}]}>SevenThree</Text>
            <Text style={styles.headerHub}> HUB</Text>
          </View>
        </View>

        {/* Top-Right User Name & Club Display */}
        <TouchableOpacity onPress={()=>navigateToSection('settings')} accessibilityRole="button" accessibilityLabel={`Account and settings, ${isGuest?'Guest':userProfile?.full_name||'Member'}`}
          style={{alignItems:'flex-end',justifyContent:'center',maxWidth:compactHeader?'37%':'43%',minHeight:minimumTouchTarget,paddingVertical:6}}>
          <Text
            style={{ color: BRAND.white, fontSize: 13, fontWeight: '800' }}
            numberOfLines={1}
          >
            {isGuest ? 'Guest' : userProfile?.full_name || 'Member'}
          </Text>
          {!isGuest && approvedUserClubNames.length > 0 && (
            <Text
              style={{ color: BRAND.orange, fontSize: 11, fontWeight: '700' }}
              numberOfLines={1}
            >
              {approvedUserClubNames.join(' • ')}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={[styles.cardSub,{textAlign:'center',paddingVertical:4}]}>Isolated Phase 3 · Remote push off</Text>
      <Modal
        visible={!!reportTarget}
        transparent
        animationType={reduceMotion?'none':'fade'}
        onRequestClose={() => setReportTarget(null)}
      >
        <ScrollView accessibilityViewIsModal onAccessibilityEscape={()=>setReportTarget(null)}
          style={{flex:1,backgroundColor:'rgba(0,0,0,0.72)'}} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{flexGrow:1,justifyContent:'flex-end',padding:12,paddingTop:Math.max(20,insets.top),paddingBottom:Math.max(20,insets.bottom)}}>
          <View style={[styles.card,{width:'100%',maxWidth:520,alignSelf:'center',borderTopLeftRadius:22,borderTopRightRadius:22}]}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Report content</Text>
            <Text style={[styles.cardSub, { marginBottom: 10 }]}>
              Why are you reporting this? An admin will review it.
            </Text>
            {REPORT_REASONS.map((reason) => (
              <TouchableOpacity accessibilityRole="button" key={reason} style={styles.photoAttachBtn} onPress={() => submitReport(reason)}>
                <Text style={styles.photoAttachText}>{reason}</Text>
              </TouchableOpacity>
            ))}
            {!!reportTarget?.authorId && reportTarget.authorId !== activeUserId && (
              <TouchableOpacity accessibilityRole="button" style={styles.guestBtn} onPress={() => {
                const authorId = reportTarget.authorId;
                setReportTarget(null);
                Alert.alert('Block this member?', 'Their posts and listings will be hidden from you. You can unblock them in your profile.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Block member', onPress: () => blockUser(authorId) },
                ]);
              }}>
                <Text style={styles.guestBtnText}>Block member</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity accessibilityRole="button" style={styles.guestBtn} onPress={() => setReportTarget(null)}>
              <Text style={styles.guestBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Modal>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <BlurTargetView ref={blurTarget} style={{flex:1}}>
        <Animated.View style={{flex:1,opacity:pageMotion.interpolate({inputRange:[0,1],outputRange:[0.92,1]}),transform:[{translateY:pageMotion.interpolate({inputRange:[0,1],outputRange:[detail?0:4,0]})},{translateX:pageMotion.interpolate({inputRange:[0,1],outputRange:[detail?12:0,0]})}]}}>
        <ScrollView
          ref={mainScroll}
          {...motionProps}
          keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}
          scrollEventThrottle={32}
          contentContainerStyle={{paddingBottom:keyboardVisible?20:dockHeight+20+insets.bottom}}
          style={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={BRAND.orange} />
          }
        >
          {refreshNotice?.section===activeSection&&<Text accessibilityLiveRegion="polite" style={styles.notice}>{refreshNotice.message}</Text>}
          {sectionLoading?<SectionSkeleton title={sectionLoadingTitle} reduceMotion={reduceMotion}/>:<>
          {activeSection==='personal'&&(isGuest||activeUserId&&activeUserId===access.id)&&(
            <MyHub key={activeUserId||'guest'} guest={isGuest} owner={adult&&!isGuest?activeUserId:null}
              profile={userProfile} photos={access.photos} clubs={clubs} events={allMatchEvents}
              logo={clubLogoUrl} names={getParticipatingClubNames} logos={getParticipatingClubLogos} followed={followedClubIds} reduced={reduceMotion}
              share={m=>handleShareLink(m.title,fixtureShareTime(m),'match/'+m.id)}
              memberships={userClubMemberships.filter(m=>m.status==='approved')}
              fixtures={allMatchEvents.filter(m=>isUpcomingFixture(m,nowMs)&&(followedMatchIds.has(m.id)||
                myFixtureClubIds.some(id=>eventInvolvesClub(m,id)))).sort((a,b)=>Number(!!b.is_live)-Number(!!a.is_live)||
                (Date.parse(a.event_timestamp)||Infinity)-(Date.parse(b.event_timestamp)||Infinity))}
              zone={clock.zone} map={openExternalMapDirections} open={m=>{navigateToSection('hub');personalMatchOrigin.current=m.id;openMatchDetail(m);}}
              settings={page=>{navigateToSection('settings');setSettingsSubPage(page);}} login={handleSignOut}
              refresh={personalRefresh} top={()=>mainScroll.current?.scrollTo({y:0,animated:false})}/>
          )}
          {activeSection === 'home' && (homeDataLoading ? <DashboardSkeleton reduceMotion={reduceMotion} /> : (
            <HomeDashboard viewerZone={clock.zone}
              guest={isGuest}
              name={userProfile?.full_name}
              match={homeMatch}
              matchNames={homeMatchNames}
              matchLogos={homeMatch ? getParticipatingClubLogos(homeMatch) : []}
              hasInterests={homeHasInterests}
              latestNews={newsPosts.slice(0, 2)}
              newsState={listRead.news}
              announcements={renderHomeAnnouncements()}
              openAvailability={()=>{setAlertsExpanded(true);navigateToSection("hub");mainScroll.current?.scrollTo({y:0,animated:false});}}
              availabilityCount={isGuest ? 0 : myNotifiedEvents.length}
              navigate={navigateToSection}
              openMatch={openHomeMatch}
              hapticsEnabled={hapticsEnabled}
            />
          ))}
          {activeSection === 'featured' && <Featured key={activeUserId || 'guest'}
            canManage={canManageFeatured} onManage={() => {setFeaturedEditId(null);navigateToSection('manage_featured');}}
            onEdit={id=>{setFeaturedEditId(id);navigateToSection('manage_featured');}}
            onRelated={openFeaturedAssociation} scrollTop={() => mainScroll.current?.scrollTo({y:0,animated:false})}
            refreshKey={featuredRefresh} />}
          {activeSection === 'manage_featured' && canManageFeatured && <FeaturedEditor key={activeUserId}
            editPostId={featuredEditId} isAdmin={isGlobalAdmin} Picker={SearchPicker} clubs={clubs} matches={allMatchEvents} leagues={leagueCatalog}
            scrollTop={() => mainScroll.current?.scrollTo({y:0,animated:false})}
            onBack={() => navigateToSection('featured')} />}
          {activeSection === 'manage_featured' && !canManageFeatured && <View style={styles.card}>
            <Text style={styles.cardSub}>You do not have Featured editing access.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => navigateToSection('featured')}>
              <Text style={styles.backBtnText}>Back to Featured</Text>
            </TouchableOpacity>
          </View>}
          {/* SECTION 1: MATCH CENTRE & RESULTS */}
          {activeSection === 'news' && (
            <View>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle} accessibilityRole="header">News & Notices</Text>
                <TouchableOpacity onPress={fetchNews}>
                  <Text style={styles.backBtnText}>↻ Refresh</Text>
                </TouchableOpacity>
              </View>

              {canPostNews && !isGuest && (
                <View style={styles.card}>
                  <Text style={styles.cardTag}>POST NEWS</Text>
                  <SearchPicker label="Category" selected={newsCategory} options={NEWS_CATEGORIES.map(c=>({id:c,label:c}))} onSelect={setNewsCategory} />
                  <TextInput accessibilityLabel="News headline" keyboardAppearance={mode}
                    style={[styles.input, { marginTop: 8 }]}
                    placeholder="Headline"
                    placeholderTextColor={BRAND.muted}
                    maxLength={120}
                    value={newsTitle}
                    onChangeText={setNewsTitle}
                  />
                  <TextInput accessibilityLabel="News text" keyboardAppearance={mode}
                    style={[styles.input, { minHeight: 100, textAlignVertical: 'top', marginTop: 8 }]}
                    placeholder="Write the news..."
                    placeholderTextColor={BRAND.muted}
                    multiline
                    maxLength={4000}
                    value={newsBody}
                    onChangeText={setNewsBody}
                  />
                  <SearchPicker label="Audience" selected={newsAudience}
                    options={[{id:'public',label:'Everyone (public)'},{id:'members',label:'Registered members'},{id:'clubs',label:'Selected clubs'},{id:'roles',label:'Selected roles'},{id:'users',label:'Individual users'}]}
                    onSelect={id=>{setNewsAudience(id);setNewsTargets([]);}} />
                  {['clubs','roles','users'].includes(newsAudience)&&(
                    <SearchPicker key={newsAudience} label="Recipients" multiple selected={newsTargets}
                      options={newsAudience==='clubs'?clubs.map(c=>({id:c.id,label:c.name})):
                        newsAudience==='roles'?[{id:'rider',label:'Riders'},{id:'club_secretary',label:'Club secretaries'},{id:'manager',label:'Managers'},{id:'volunteer',label:'Volunteers'},{id:'spectator',label:'Spectators'}]:
                        allProfiles.map(p=>({id:p.id,label:p.full_name||'Unnamed member'}))}
                      onSelect={id=>setNewsTargets(prev=>prev.includes(id)?prev.filter(v=>v!==id):[...prev,id])} />
                  )}
                  <Text style={styles.cardSub}>{newsAudience==='public'?'Visible to guests and members.':'Restricted to the selected audience, the author and global administrators.'}</Text>
                  {(isGlobalAdmin||hasGrant('send_notifications')) && (
                    <View style={styles.settingSwitchRow}>
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={styles.membershipClub}>Send audience notification</Text>
                        <Text style={styles.cardSub}>Alerts only eligible recipients with notifications enabled.</Text>
                      </View>
                      <Switch
                        value={newsPushAll}
                        onValueChange={setNewsPushAll}
                        trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                        thumbColor={BRAND.onSolid}
                      />
                    </View>
                  )}
                  <TouchableOpacity style={styles.primaryBtn} onPress={handlePostNews} disabled={postingNews}>
                    {postingNews ? (
                      <ActivityIndicator color={BRAND.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>Publish</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {!!(!newsPosts.length&&listRead.news!=='ready')&&<ListFeedback state={listRead.news} label="News" onRetry={fetchNews}/>}
              {newsPosts.length === 0 ? (listRead.news==='ready'&&(
                <View style={styles.card}>
                  <Text style={styles.cardTag}>NEWS</Text>
                  <Text style={styles.cardTitle}>Nothing posted yet</Text>
                  <Text style={styles.cardSub}>Official news, rule changes and cancellations will appear here.</Text>
                </View>
              )) : (
                newsPosts.map((post) => (
                  <View key={post.id} style={[styles.card,{gap:6}]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTag, { flexShrink: 1 }]}>
                        {post.category.toUpperCase()} • {dateTimeLabel(post.created_at,clock.zone,true)}
                      </Text>
                      {canPostNews && !isGuest && post.author_id === session?.user?.id && (
                        <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={() => handleDeleteNews(post)}>
                          <Text style={styles.cardSub}>Delete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    {post.audience_type&&post.audience_type!=='public'&&<Text style={styles.cardSub}>Restricted notice · {post.audience_type}</Text>}
                    <Text style={styles.cardTitle}>{post.title}</Text>
                    <Text style={[styles.postBody, { marginTop: 6 }]}>{post.body}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {activeSection === 'hub' && !activeViewingMatch && viewingChampionshipId && (
            <ChampionshipHub key={viewingChampionshipId + ':' + (session?.user?.id || 'guest')}
              id={viewingChampionshipId} userId={session?.user?.id} nowMs={nowMs} refreshToken={championshipRefresh}
              close={closeChampionship}
              openFixture={openMatchDetail} fixtures={allMatchEvents}
              styles={styles} brand={BRAND} SearchPicker={SearchPicker} onFollowChange={fetchChampionshipReminders}/>
          )}
          {activeSection === 'hub' && !activeViewingMatch && !viewingChampionshipId && (
            <View>
              {!isGuest && myNotifiedEvents.length > 0 && (
                <View style={{ marginBottom: 14 }}>
                  <TouchableOpacity style={styles.availabilitySummary} accessibilityState={{expanded:alertsExpanded}}
                    accessibilityHint="Show or hide events and respond to availability requests"
                    onPress={()=>{selectHaptic(hapticsEnabled);setAlertsExpanded(v=>!v);}}>
                    <HubIcon name="calendar" size={21} color={BRAND.accent}/>
                    <Text style={[styles.cardTitle,{flex:1,fontSize:16}]}>Availability ({myNotifiedEvents.length})</Text>
                    <Text style={styles.backBtnText}>{alertsExpanded?'Hide':'Respond'}</Text>
                  </TouchableOpacity>
                  {alertsExpanded&&myNotifiedEvents.map((ev) => {
                    const clubNames = getParticipatingClubNames(ev).join(' / ') || 'Club';
                    const myResp = eventAvailability.find(
                      (a) => a.event_id === ev.id && a.user_id === session?.user?.id
                    )?.status;
                    return (
                      <View key={ev.id} style={[styles.card, styles.cardHighlight]}>
                        <Text style={styles.cardTag}>
                          {clubNames.toUpperCase()} • {ev.event_type === 'training' ? 'TRAINING' : 'FIXTURE'}
                        </Text>
                        <Text style={styles.cardTitle}>{ev.title}</Text>
                        <Text style={styles.cardSub}>{fixtureDisplay(ev,clock.zone).compact}</Text>
                        <View style={[styles.rolePickRow, { marginTop: 12 }]}>
                          <TouchableOpacity
                            style={[styles.availChoiceBtn, myResp === 'going' && styles.availGoingActive]}
                            disabled={savingAvailability.includes(ev.id)}
                            accessibilityRole="button" accessibilityState={{disabled:savingAvailability.includes(ev.id),selected:myResp==='going'}}
                            onPress={() => setRiderAvailability(ev.id, 'going')}
                          >
                            <Text style={styles.chipText}>{myResp === 'going' ? '✓ GOING' : 'GOING'}</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.availChoiceBtn, myResp === 'not_going' && styles.availNotGoingActive]}
                            disabled={savingAvailability.includes(ev.id)}
                            accessibilityRole="button" accessibilityState={{disabled:savingAvailability.includes(ev.id),selected:myResp==='not_going'}}
                            onPress={() => setRiderAvailability(ev.id, 'not_going')}
                          >
                            <Text style={styles.chipText}>
                              {myResp === 'not_going' ? '✕ NOT GOING' : 'NOT GOING'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle} accessibilityRole="header">Match Centre</Text>
                {canCreateAnyFixture && (
                  <TouchableOpacity
                    style={styles.smallOrangeBtn}
                    onPress={() => {
                      setEditingFixtureDetails(null);
                      setNewEventType('match');
                      resetFixtureTime();
                      setNewEventTitle('');
                      setNewEventVenue('');
                      setVenueSearchResults([]);
                      setSelectedVenueCoords(null);
                      setFixtureClubIds([]);
                      setCreatingFixtureInHub(!creatingFixtureInHub);
                    }}
                  >
                    <Text style={styles.smallOrangeBtnText}>
                      {creatingFixtureInHub ? 'Cancel' : '+ Add Fixture'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {creatingFixtureInHub &&
                renderScheduleForm({
                  allowClubPick: true,
                  allowTrainingToggle: false,
                })}


              <TouchableOpacity accessibilityRole="link" style={styles.backBtn}
                onPress={()=>Linking.openURL('mailto:'+SUPPORT_EMAIL+'?subject=Championship%20information')
                  .catch(()=>Alert.alert('Championship information','Email '+SUPPORT_EMAIL))}>
                <Text style={styles.backBtnText}>Submit championship information by email</Text>
              </TouchableOpacity>

              {/* Upcoming vs Past Matches Toggle */}
              <View style={styles.toggleRow}>
                <TouchableOpacity
                  accessibilityRole="button" accessibilityState={{selected:matchCentreTab==='upcoming'}}
                  style={[styles.toggleBtn, matchCentreTab === 'upcoming' && styles.toggleBtnActive]}
                  onPress={() => {selectHaptic(hapticsEnabled);setMatchCentreTab('upcoming');}}
                >
                  <Text style={styles.toggleText}>Upcoming</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button" accessibilityState={{selected:matchCentreTab==='past'}}
                  style={[styles.toggleBtn, matchCentreTab === 'past' && styles.toggleBtnActive]}
                  onPress={() => {selectHaptic(hapticsEnabled);setMatchCentreTab('past');}}
                >
                  <Text style={styles.toggleText}>Past Matches</Text>
                </TouchableOpacity>
              </View>
              {!isGuest && (
                <View style={styles.rolePickRow}>
                  <TouchableOpacity style={[styles.chip,onlyMyClubs&&styles.chipSelected]} accessibilityRole="button" accessibilityState={{selected:onlyMyClubs}} onPress={()=>{setOnlyMyClubs(!onlyMyClubs);setOnlyFollowedMatches(false);}}>
                    <Text style={styles.chipText}>{onlyMyClubs?'✓ ':''}My Clubs</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.chip,onlyFollowedMatches&&styles.chipSelected]} accessibilityRole="button" accessibilityState={{selected:onlyFollowedMatches}} onPress={()=>{setOnlyFollowedMatches(!onlyFollowedMatches);setOnlyMyClubs(false);}}>
                    <Text style={styles.chipText}>{onlyFollowedMatches?'✓ ':''}Following ({matchFollows.length})</Text>
                  </TouchableOpacity>
                </View>
              )}
              <SearchPicker label="Category" options={SORTED_LEAGUE_FILTERS.map(c => ({id:c,label:c}))} selected={leagueCategoryFilter} onSelect={setLeagueCategoryFilter} />

              {matchCentreTab==='upcoming' && weekendFixtures.length>0 && (
                <ResultsExports styles={styles} brand={BRAND} report={{
                  title:'Weekend fixtures',subtitle:'Upcoming Cycle Speedway',columns:['Fixture','Track time','Venue'],
                  rows:weekendFixtures.map(f=>[f.title,fixtureDisplay(f).track,f.venue]),footer:'Track times shown',
                }}/>
              )}
              {matchCentreTab === 'upcoming' ? (
                upcomingMonthGroups.length === 0 ? (
                  <View style={styles.card}>
                    <Text style={styles.cardTag}>FIXTURES</Text>
                    <Text style={styles.cardTitle}>No Upcoming Matches Listed</Text>
                    <Text style={styles.cardSub}>
                      Regional Admins, Club Secretaries, and Managers can create fixtures using “+ Add Fixture” above.
                    </Text>
                  </View>
                ) : (
                  upcomingMonthGroups.map((group) => (
                    <View key={group.monthLabel} style={{ marginBottom: 14 }}>
                      <MonthHeader label={group.monthLabel} count={group.cards.length} expanded={!!expandedMonths['upcoming:'+group.monthLabel]} reduceMotion={reduceMotion} hapticsEnabled={hapticsEnabled}
                        onPress={()=>setExpandedMonths(prev=>({...prev,['upcoming:'+group.monthLabel]:!prev['upcoming:'+group.monthLabel]}))}/>
                      {expandedMonths['upcoming:'+group.monthLabel]&&group.cards.map(({fixture:m, championship})=> championship ? (
                        <ChampionshipCard key={'championship:'+championship.id} edition={championship} meetings={championshipIndex.meetings}
                          events={allMatchEvents} open={openChampionship} styles={styles}/>
                      ) : (
                        <FixtureCard viewerZone={clock.zone} key={m.id} match={m} names={getParticipatingClubNames(m)} logos={getParticipatingClubLogos(m)} onOpen={()=>openMatchDetail(m)}
                          onShare={()=>handleShareLink(m.title,`${m.competition||'Fixture'} • ${fixtureShareTime(m)}`,`match/${m.id}`)}/>
                      ))}
                    </View>
                  ))
                )
              ) : (
                <View>
                  <SearchPicker label="Season" selected={String(effectiveArchiveYear)} options={archiveYears.map(y=>({id:String(y),label:y+' Season'}))} onSelect={y=>setSelectedArchiveYear(Number(y))} />

                  {pastMonthGroups.length === 0 ? (
                    <View style={styles.card}>
                      <Text style={styles.cardTitle}>No Past Matches in {effectiveArchiveYear}</Text>
                      <Text style={styles.cardSub}>
                        Completed matches appear here automatically, where match reports and scoresheets can be added.
                      </Text>
                    </View>
                  ) : (
                    pastMonthGroups.map(group=>(
                      <View key={group.monthLabel} style={{marginBottom:14}}>
                        <MonthHeader label={group.monthLabel} count={group.cards.length} expanded={!!expandedMonths['past:'+group.monthLabel]} reduceMotion={reduceMotion} hapticsEnabled={hapticsEnabled}
                          onPress={()=>setExpandedMonths(prev=>({...prev,['past:'+group.monthLabel]:!prev['past:'+group.monthLabel]}))}/>
                        {expandedMonths['past:'+group.monthLabel]&&group.cards.map(({fixture:m, championship})=> championship ? (
                        <ChampionshipCard key={'championship:'+championship.id} edition={championship} meetings={championshipIndex.meetings}
                          events={allMatchEvents} open={openChampionship} styles={styles}/>
                      ) : (
                          <FixtureCard viewerZone={clock.zone} key={m.id} match={m} names={getParticipatingClubNames(m)} logos={getParticipatingClubLogos(m)} past onOpen={()=>openMatchDetail(m)}
                            onShare={()=>handleShareLink(`${m.title}${m.result_summary?' — '+m.result_summary:''}`,`${m.competition||'Match'} • ${fixtureShareTime(m)}`,`match/${m.id}`)}/>
                        ))}
                      </View>
                    ))
                  )}
                </View>
              )}
            </View>
          )}

          {/* MATCH DETAIL, LIVE SCORING (TEAM & INDIVIDUAL), MAP & SCORESHEET VIEW */}
          {activeSection === 'hub' && activeViewingMatch && (
            <View>
              <View style={styles.rowBetween}>
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={backFromMatch}
                  accessibilityRole="button"
                >
                  <Text style={styles.backBtnText}>{personalMatchOrigin.current===activeViewingMatch.id?'← Back to My Hub':viewingChampionshipId?'← Back to championship':'← Back to Match Centre'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.smallOrangeBtn}
                  onPress={() =>
                    handleShareLink(
                      `${activeViewingMatch.title}${activeViewingMatch.result_summary ? ` — ${activeViewingMatch.result_summary}` : ''}`,
                      `${activeViewingMatch.competition || 'Fixture'} • ${fixtureShareTime(activeViewingMatch)}`,
                      `match/${activeViewingMatch.id}`
                    )
                  }
                >
                  <Text style={styles.smallOrangeBtnText}>🔗 Share</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                {/* Badge row kept separate from action buttons so LIVE SCORE never pushes Delete off-screen */}
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  {activeViewingMatch.is_live && (
                    <View style={[styles.soldBadge, { backgroundColor: BRAND.solidGreen }]}>
                      <Text style={[styles.soldBadgeText,{color:BRAND.onSolid}]}>● LIVE SCORE</Text>
                    </View>
                  )}
                  <Text style={styles.cardTag}>
                    {(activeViewingMatch.competition || 'CYCLE SPEEDWAY FIXTURE').toUpperCase()}
                  </Text>
                </View>

                {!isGuest &&
                  (canEditFixtureDetails(activeViewingMatch) || canEditMatchOrLiveScore(activeViewingMatch) ||
                    canDeleteMatch(activeViewingMatch)) && (
                    <View style={[styles.rolePickRow, { marginTop: 10 }]}>
                      {canEditFixtureDetails(activeViewingMatch) && !groupedMeetingIds.has(activeViewingMatch.id) && (
                        <TouchableOpacity style={styles.smallOrangeBtn} disabled={creatingEvent}
                          onPress={() => editingFixtureDetails ? setEditingFixtureDetails(null) : beginEditFixture(activeViewingMatch)}>
                          <Text style={styles.smallOrangeBtnText}>{editingFixtureDetails ? 'Cancel Edit' : '✎ Edit Fixture'}</Text>
                        </TouchableOpacity>
                      )}
                      {canEditMatchOrLiveScore(activeViewingMatch) && !editingFixtureDetails && (
                        <TouchableOpacity
                          style={styles.smallOrangeBtn}
                          onPress={() => setEditingMatchReport(value => !value)}
                        >
                          <Text style={styles.smallOrangeBtnText}>
                            {editingMatchReport ? 'Close editor' : '✎ Update Score / Report'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {canDeleteMatch(activeViewingMatch) && (
                        <TouchableOpacity
                          style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidRed }]}
                          onPress={() => confirmDeleteMatch(activeViewingMatch)}
                          disabled={deletingMatch}
                        >
                          <Text style={styles.smallOrangeBtnText}>
                            {deletingMatch ? '...' : '🗑 Delete'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}

                {editingFixtureDetails === activeViewingMatch.id && <>
                  {renderScheduleForm({ allowClubPick: true, allowTrainingToggle: false })}
                  {renderScorekeepers(activeViewingMatch)}
                </>}
                <Text style={[styles.sectionTitle, { marginTop: 10, marginBottom: 4 }]}>
                  {activeViewingMatch.title}
                </Text>
                {!!activeViewingMatch.result_summary && <ScorePanel match={activeViewingMatch} reduceMotion={reduceMotion}/>}
                <FixtureStart event={activeViewingMatch} viewer={clock.zone} />
                {!!activeViewingMatch.event_timezone&&<TouchableOpacity accessibilityRole="button" style={styles.chip}
                  onPress={async()=>{try { if(!await shareFixtureCalendar(activeViewingMatch)) Alert.alert('Calendar export unavailable'); }
                    catch { Alert.alert('Could not export fixture'); }}}>
                  <Text style={styles.chipText}>Add to calendar</Text>
                </TouchableOpacity>}
                {getParticipatingClubs(activeViewingMatch).length>0&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12}}>{getParticipatingClubs(activeViewingMatch).map(c=><View key={c.id} style={{flexDirection:'row',alignItems:'center',gap:7,maxWidth:'100%',paddingRight:5}}><ClubBadge name={c.name} logoUrl={clubLogoUrl(c.id)} size={34}/><Text style={[styles.membershipClub,{flexShrink:1}]}>{c.name}</Text></View>)}</View>}
                {!isGuest&&session?.user&&(
                  <View style={[styles.secretaryBox,{marginTop:12,gap:8}]}>
                    <View style={styles.rowBetween}>
                      <View style={{flex:1,paddingRight:10}}>
                        <Text style={styles.membershipClub}>{activeMatchFollow?'★ Following this match':'Follow this match'}</Text>
                        <Text style={styles.cardSub}>Keep track of this fixture, even if your club isn’t racing.</Text>
                      </View>
                      <TouchableOpacity style={[styles.chip,activeMatchFollow&&styles.chipSelected]} disabled={savingMatchFollow} onPress={()=>activeMatchFollow?saveMatchFollow(activeViewingMatch,'unfollow'):chooseMatchFollow(activeViewingMatch)}>
                        <Text style={styles.chipText}>{savingMatchFollow?'Saving…':activeMatchFollow?'Unfollow':'+ Follow'}</Text>
                      </TouchableOpacity>
                    </View>
                    {activeMatchFollow&&<View style={styles.rowBetween}>
                      <View style={{flex:1,paddingRight:10}}><Text style={styles.membershipClub}>Result notifications</Text><Text style={styles.cardSub}>One alert when the result is published, not every live-score change.</Text></View>
                      <Switch value={activeMatchFollow.notify_results} disabled={savingMatchFollow} onValueChange={v=>saveMatchFollow(activeViewingMatch,'preference',v)} trackColor={{false:BRAND.switchOff,true:BRAND.orange}} thumbColor={BRAND.onSolid}/>
                    </View>}
                    {process.env.EXPO_PUBLIC_PHASE3_TEST==='1'&&process.env.EXPO_PUBLIC_LIVE_PREVIEW==='1'&&
                      adult&&activeMatchFollow?.notify_results&&activeUserId===access.id&&
                      <LivePreview key={activeUserId+activeViewingMatch.id+':'+activeViewingMatch.fixture_revision}
                        owner={activeUserId} fixture={activeViewingMatch.id} version={activeViewingMatch.fixture_revision}
                        live={activeViewingMatch.is_live}/>}
                  </View>
                )}

                {activeViewingMatch.venue ? (
                  <TouchableOpacity
                    style={styles.secretaryBox}
                    onPress={() =>
                      openExternalMapDirections(
                        activeViewingMatch.venue,
                        activeViewingMatch.venue_lat,
                        activeViewingMatch.venue_lng
                      )
                    }
                  >
                    <Text style={styles.cardTag}>🗺️ TRACK LOCATION & DIRECTIONS</Text>
                    <Text style={[styles.membershipClub, { marginTop: 4 }]}>
                      📍 {activeViewingMatch.venue}
                    </Text>
                    <Text style={[styles.contactLinkText, { marginTop: 4 }]}>
                      Tap to open in Maps for directions →
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {getParticipatingClubNames(activeViewingMatch).length > 0 && (
                  <Text style={[styles.cardSub, { marginTop: 8 }]}>
                    Clubs: {getParticipatingClubNames(activeViewingMatch).join(', ')}
                  </Text>
                )}

                {Array.isArray(activeViewingMatch.individual_scores) &&
                  activeViewingMatch.individual_scores.length > 0 && (
                    <View style={styles.secretaryBox}>
                      <Text style={styles.cardTag}>INDIVIDUAL RIDER SCORES</Text>
                      {activeViewingMatch.individual_scores.map((entry, idx) => (
                        <View
                          key={`${entry.rider}-${idx}`}
                          style={[
                            styles.rowBetween,
                            {
                              paddingVertical: 6,
                              borderBottomWidth: 1,
                              borderBottomColor: BRAND.border,
                            },
                          ]}
                        >
                          <Text style={styles.membershipClub}>
                            {idx + 1}. {entry.rider}
                          </Text>
                          <Text style={styles.tablePoints}>
                            {entry.points} pts
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                {automaticFixtureLeague && <AutomaticFixture
                  key={'official-result:' + activeViewingMatch.id + ':' + (session?.user?.id || 'guest')}
                  styles={styles} fixture={activeViewingMatch} league={automaticFixtureLeague}
                  canScore={canEditMatchOrLiveScore(activeViewingMatch)}

                  onPublished={async notify => {
                    if (notify) requestServerPush({ kind: 'match_result', event_id: activeViewingMatch.id });
                    await fetchClubEventsAndAvailability();
                  }} />}

                {activeViewingMatch.match_report ? (
                  <View style={styles.secretaryBox}>
                    <Text style={styles.cardTag}>MATCH REPORT</Text>
                    <Text style={styles.postBody}>{activeViewingMatch.match_report}</Text>
                  </View>
                ) : null}

                {activeViewingMatch.event_type === 'match' && (
                  <FixtureReports key={'external-reports:' + activeViewingMatch.id + ':' + (session?.user?.id || 'guest')}
                    eventId={activeViewingMatch.id} canEdit={canEditFixtureDetails(activeViewingMatch)}
                    styles={styles} brand={BRAND}/>
                )}

                {activeViewingMatch.is_live&&!editingMatchReport&&(matchConnection==='offline'||matchConnection==='unavailable')&&
                  <Text accessibilityLiveRegion="polite" style={styles.cardSub}>Live score refresh unavailable. Showing the last loaded score.</Text>}
                <FixtureExports key={activeViewingMatch.id} fixture={activeViewingMatch} clubs={clubs} nowMs={nowMs}
                  clubNames={getParticipatingClubNames(activeViewingMatch)}
                  clubLogos={Object.fromEntries(getParticipatingClubs(activeViewingMatch).map(club=>[club.name,clubLogoUrl(club.id)]))} styles={styles} brand={BRAND}
                  canEdit={canEditFixtureDetails(activeViewingMatch)} localLink={buildAppDeepLink('match/'+activeViewingMatch.id)}/>

                {(activeViewingMatch.scoresheet_urls || []).length > 0 && (
                  <View style={styles.secretaryBox}>
                    <Text style={styles.cardTag}>
                      HISTORICAL SCORESHEETS & MATCH PHOTOS ({activeViewingMatch.scoresheet_urls.length})
                    </Text>
                    {activeViewingMatch.scoresheet_urls.map((url, idx) => (
                      <View key={`${url}-${idx}`} style={{ marginTop: 10 }}>
                        <Image source={{ uri: url }} style={styles.postImage} />
                      </View>
                    ))}
                  </View>
                )}
                {adult&&<OfficialFixturePhotos key={activeViewingMatch.id} fixture={activeViewingMatch.id}
                  canManage={canEditFixtureDetails(activeViewingMatch)} editing={editingMatchReport}
                  resultKey={activeViewingMatch}/> }

              </View>

              {adult && (canEditMatchOrLiveScore(activeViewingMatch) || editingMatchReport) &&
                <MatchScoreEditor key={activeViewingMatch.id + ':' + activeUserId}
                  id={activeViewingMatch.id} session={session} editing={editingMatchReport}
                  connection={matchConnection} onClose={()=>setEditingMatchReport(false)}
                  onSaved={(data, fields, cleared)=>matchScoreSaved(activeViewingMatch.id, data, fields, cleared)} />}
              {editingMatchReport && renderScorekeepers(activeViewingMatch)}

            </View>
          )}

          {/* SECTION 2: LEAGUE STANDINGS (SEASON TABS + REGION + ALPHABETICAL LEAGUES + P & PTS) */}
          {activeSection==='standings' && !!toolId && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={returnToTools}>
            <Text style={styles.backBtnText}>← My admin tools</Text>
            <Text style={styles.cardTitle}>Manage standings · {selectedStandingsLeague}</Text>
          </TouchableOpacity>}
          {activeSection === 'standings' && (!toolId || managedLeagues.some(l=>l.name===selectedStandingsLeague)) && (
            <View>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle} accessibilityRole="header">League Standings</Text>
                <TouchableOpacity disabled={savingStandings} onPress={() => {
                  fetchLeagueStandings();
                  setAutomaticRefresh(value => value + 1);
                }}>
                  <Text style={styles.backBtnText}>↻ Refresh</Text>
                </TouchableOpacity>
              </View>

              {/* Season Selector */}
              <View style={styles.toggleRow}>
                {STANDINGS_SEASONS.map((yr) => (
                  <TouchableOpacity
                    key={yr}
                    accessibilityRole="button" accessibilityState={{selected:selectedStandingsSeason===yr}}
                    style={[styles.toggleBtn, selectedStandingsSeason === yr && styles.toggleBtnActive]}
                    onPress={() => {if(!standingsWriteBusy.current){resetStandingDraft();setSelectedStandingsSeason(yr);}}}
                  >
                    <Text style={styles.toggleText}>{yr} Season</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {!toolId && <>
              <SearchPicker label="Region" options={standingsGroups.map(g => ({id:g.region,label:g.region}))}
                selected={selectedStandingsRegion} onSelect={region => {
                  if(standingsWriteBusy.current)return;
                  resetStandingDraft();setSelectedStandingsRegion(region);
                  setSelectedStandingsLeague(standingsGroups.find(g => g.region === region)?.leagues[0] || '');
                }} />
              <SearchPicker label="League" options={activeRegionLeaguesSorted.map(name => ({id:name,label:name}))}
                selected={selectedStandingsLeague} onSelect={name=>{if(!standingsWriteBusy.current){resetStandingDraft();setSelectedStandingsLeague(name);}}} />
              </>}
              {automaticKey && !autoLookup &&
                <Text style={styles.cardSub}>Checking standings mode…</Text>}
              {!!autoLookup?.error && <Text style={styles.cardSub}>Standings mode is unavailable. Refresh to try again.</Text>}
              {automaticKey && autoLookup && !autoLookup.error && <AutomaticSeason
                key={automaticKey + ':' + String(!!automaticSeason?.automatic) + ':' + (session?.user?.id || 'guest') + ':' + automaticRefresh}
                logoForRow={row=>clubLogoUrl(standingClubId(row))} styles={styles} season={automaticSeason} league={standingsLeagueEntry} year={selectedStandingsSeason}
                canManage={!isGuest && !!session?.user?.id && canManageSelectedStandings}
              />}
              {canUseManualStandings && <>
              {!isGuest&&canManageSelectedStandings&&(
                <TouchableOpacity style={styles.primaryBtn} disabled={savingStandings}
                  onPress={()=>{if(addingStandingRow)resetStandingDraft();else{resetStandingDraft();setAddingStandingRow(true);}}}>
                  <Text style={styles.primaryBtnText}>{addingStandingRow?'Cancel':'+ Add Team — '+selectedStandingsLeague}</Text>
                </TouchableOpacity>
              )}
              {addingStandingRow && canManageSelectedStandings && (
                <View style={[styles.card, styles.cardHighlight]}>
                  <Text style={styles.cardTag}>
                    {standingEditId?'EDIT TEAM':'ADD TEAM'} • {selectedStandingsSeason} • {selectedStandingsLeague.toUpperCase()}
                  </Text>
                  <Text style={styles.label}>Team / Club Name</Text>
                  <TextInput keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="e.g. Club A"
                    placeholderTextColor={BRAND.muted}
                    value={stTeamName}
                    onChangeText={setStTeamName}
                  />
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { textAlign: 'center' }]}>Played (P)</Text>
                      <TextInput keyboardAppearance={mode}
                        style={[styles.input, { textAlign: 'center' }]}
                        keyboardType="numeric"
                        value={stPlayed}
                        onChangeText={setStPlayed}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.label, { textAlign: 'center' }]}>Points (Pts)</Text>
                      <TextInput keyboardAppearance={mode}
                        style={[styles.input, { textAlign: 'center' }]}
                        keyboardType="numeric"
                        value={stPoints}
                        onChangeText={setStPoints}
                      />
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleSaveStandingRow}
                    disabled={savingStandings}
                  >
                    <Text style={styles.primaryBtnText}>{savingStandings?'Saving...':standingEditId?'Save Changes':'Save Team Row'}</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.cardTag}>
                  {selectedStandingsSeason} SEASON · {selectedStandingsRegion.toUpperCase()}
                </Text>
                <Text accessibilityRole="header" style={styles.cardTitle}>{selectedStandingsLeague}</Text>

                {filteredStandingsRows.length>0 && <ResultsExports styles={styles} brand={BRAND} report={{
                  title:selectedStandingsLeague,subtitle:selectedStandingsSeason+' league standings',columns:['Position','Team','Played','Points'],
                  rows:filteredStandingsRows.map((r,i)=>[i+1,r.team_name,r.played,r.league_points]),footer:'Published league standings',
                }}/>}

                {filteredStandingsRows.length>0 && <StandingsHeader layout={manualLayout}/>}
                {filteredStandingsRows.length===0&&listRead.standings!=='ready' ?
                  <ListFeedback state={listRead.standings} label="Standings" onRetry={fetchLeagueStandings}/> :
                  filteredStandingsRows.length === 0 ? (
                  <Text style={[styles.cardSub, { marginTop: 12 }]}>
                    No {selectedStandingsSeason} standings entered for {selectedStandingsLeague} yet. {canManageSelectedStandings?'Use Add Team above to create the first row.':'An authorised standings administrator can add teams.'}
                  </Text>
                ) : (
                  filteredStandingsRows.map((row, idx) => (
                    <View key={row.id} style={styles.sectionRow}>
                      <StandingsLine row={row} position={idx+1} layout={manualLayout}
                        logoUrl={clubLogoUrl(standingClubId(row))}/>

                      {!isGuest && canManageSelectedStandings && (
                        <View style={[styles.rolePickRow, { marginTop: 8 }]}>
                          <TouchableOpacity
                            style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidNeutral }]}
                            onPress={() => adjustStandingRow(row, 0, 1)}
                          >
                            <Text style={styles.smallOrangeBtnText}>+1 P</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.smallOrangeBtn}
                            onPress={() => adjustStandingRow(row, 2, 1)}
                          >
                            <Text style={styles.smallOrangeBtnText}>+1 P & +2 Pts</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.smallOrangeBtn, { backgroundColor: BRAND.solidNeutral }]}
                            onPress={() => adjustStandingRow(row, 1, 0)}
                          >
                            <Text style={styles.smallOrangeBtnText}>+1 Pt</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.smallOrangeBtn} disabled={savingStandings} onPress={()=>beginStandingEdit(row)}>
                            <Text style={styles.smallOrangeBtnText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity disabled={savingStandings} onPress={() => deleteStandingRow(row.id)}>
                            <Text style={{ color: BRAND.red, fontSize: 12, fontWeight: '700', marginLeft: 6 }}>
                              Remove
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  ))
                )}
              </View>
              </>}
            </View>
          )}

          {/* SECTION 3: MY CLUBS */}
          {activeSection === 'my_clubs' && !viewingClub && !managingClub && (
            <View>
              <Text style={styles.sectionTitle} accessibilityRole="header">My Clubs & Squads</Text>
              {pendingJoinRequestsByClub.size > 0 && <View style={{marginBottom:14}}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>Join requests</Text>
                {clubs.filter(club=>pendingJoinRequestsByClub.has(club.id)).map(club=>
                  <TouchableOpacity accessibilityRole="button" key={club.id} style={[styles.card,styles.cardHighlight]}
                    onPress={()=>{openManageClubPanel(club);setClubTask('Membership requests');}}>
                    <Text style={styles.cardTitle}>{club.name}</Text>
                    <Text style={styles.cardSub}>{pendingJoinRequestsByClub.get(club.id)} pending · Review requests</Text>
                  </TouchableOpacity>)}
              </View>}
              {isGuest ? (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Browsing as Guest</Text>
                  <Text style={styles.cardSub}>
                    Sign in or create an account to link your club(s) or international squad.
                  </Text>
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleSignOut}>
                    <Text style={styles.primaryBtnText}>Sign In / Register</Text>
                  </TouchableOpacity>
                </View>
              ) : userClubMemberships.length === 0 ? (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>No Clubs Assigned Yet</Text>
                  <Text style={styles.cardSub}>
                    You can request to join a club anytime in Settings → Profile & Club Memberships.
                  </Text>
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => {
                      setActiveSection('settings');
                      setSettingsSubPage('profile');
                    }}
                  >
                    <Text style={styles.primaryBtnText}>Add a Club in Profile →</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                userClubMemberships.map((membership) => {
                  const clubObj = clubs.find((c) => c.id === membership.club_id);
                  if (!clubObj) return null;
                  const clubVisibleRoles = (membership.roles || []).filter((r) => r !== 'admin');
                  const hasAdmin = canOpenClubAdmin(clubObj.id);
                  const pendingCount = pendingJoinRequestsByClub.get(clubObj.id) || 0;

                  return (
                    <TouchableOpacity
                      key={membership.id}
                      style={styles.card}
                      onPress={() => {
                        setRosterRoleFilter('all');
                        setClubPanel(null);
    setViewingClub(clubObj);
                        fetchClubEventsAndAvailability();
                      }}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTag}>{clubObj.region.toUpperCase()}</Text>
                        {membership.status === 'pending' ? (
                          <Text style={styles.pendingStatusText}>⏳ PENDING APPROVAL</Text>
                        ) : (
                          <Text style={styles.backBtnText}>Open Club Hub →</Text>
                        )}
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
                        <ClubBadge name={clubObj.name} logoUrl={clubLogoUrl(clubObj.id)} size={44} />
                        <Text style={styles.cardTitle}>{clubObj.name}</Text>
                        {pendingCount > 0 && <ClubNotificationDot />}
                      </View>
                      <Text style={styles.cardSub}>{clubObj.track_address}</Text>

                      <View style={[styles.badgeContainer, { marginTop: 10 }]}>
                        {clubVisibleRoles.map((r) => (
                          <View key={r} style={styles.miniBadge}>
                            <Text style={styles.miniBadgeText}>{r.replace('_', ' ').toUpperCase()}</Text>
                          </View>
                        ))}
                      </View>

                      {hasAdmin && (
                        <TouchableOpacity
                          style={styles.manageClubBtn}
                          onPress={() => openManageClubPanel(clubObj)}
                        >
                          <Text style={styles.manageClubBtnText}>
                            ⚙ Manage Club {pendingCount > 0 ? `(${pendingCount} Pending)` : '(Schedule & Members)'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}

          {activeSection === 'my_clubs' && viewingClub && !managingClub &&
            renderClubHubView('← Back to My Clubs')}
          {activeSection === 'my_clubs' && managingClub && renderManageClubView()}

          {/* SECTION 4: CLUB DIRECTORY */}
          {activeSection === 'directory' && !selectedCountry && (
            <View>
              <Text style={styles.sectionTitle} accessibilityRole="header">Club Directory</Text>
              {[
                { name: 'United Kingdom', sub: 'CSF regions and home nations squads' },
                { name: 'Australia', sub: 'Cycle Speedway Australia' },
                { name: 'Poland', sub: 'CS Polska' },
              ].map((country) => (
                <TouchableOpacity
                  key={country.name}
                  style={styles.card}
                  onPress={() => setSelectedCountry(country.name)}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{country.name}</Text>
                    <Text style={styles.backBtnText}>Open →</Text>
                  </View>
                  <Text style={styles.cardSub}>{country.sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {activeSection === 'directory' && selectedCountry && !selectedClubRegion && !viewingClub && !managingClub && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedCountry(null)}>
                <Text style={styles.backBtnText}>← Back to Countries</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">{selectedCountry}</Text>
              {selectedCountry === 'United Kingdom' ? (
                UK_REGIONS.map((region) => {
                  const count = clubsForDirectory(clubs, selectedCountry, region).length;
                  return (
                    <TouchableOpacity
                      key={region}
                      style={styles.card}
                      onPress={() => setSelectedClubRegion(region)}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>
                          {region === 'International'
                            ? 'International Squads (England, Scotland, Wales, Ireland, GB)'
                            : region}
                        </Text>
                        <Text style={styles.backBtnText}>{count} →</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              ) : (
                renderDirectoryClubCards(clubsForDirectory(clubs, selectedCountry))
              )}
            </View>
          )}

          {activeSection === 'directory' && selectedCountry && selectedClubRegion && !viewingClub && !managingClub && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedClubRegion(null)}>
                <Text style={styles.backBtnText}>← Back to {selectedCountry} Regions</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">{selectedClubRegion}</Text>
              {renderDirectoryClubCards(clubsForDirectory(clubs, selectedCountry, selectedClubRegion))}
            </View>
          )}

          {activeSection === 'directory' && viewingClub && !managingClub &&
            renderClubHubView(`← Back to ${selectedClubRegion || selectedCountry || 'Directory'}`)}
          {activeSection === 'directory' && managingClub && renderManageClubView()}

          {/* SECTION 5: CS MARKETPLACE */}
          {activeSection === 'regulations' && (
            <RegulationsLibrary key={session?.user?.id || 'guest'} refreshToken={regulationsRefresh}
              leagues={leagueCatalog} brand={BRAND} styles={styles} SearchPicker={SearchPicker}/>
          )}

          {activeSection==='marketplace'&&!marketOpen&&(junior&&access.marketplace?
            <JuniorSpace photos={access.photos} market report={setReportTarget}/>:<Text style={styles.cardSub}>{adult?'Marketplace is currently closed.':'Marketplace requires an eligible adult account.'}</Text>)}
          {activeSection === 'marketplace' && marketOpen && !selectedListing && (
            <View>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle} accessibilityRole="header">CS Marketplace</Text>
                <TouchableOpacity
                  style={styles.smallOrangeBtn}
                  onPress={() => {
                    if (isGuest) {
                      showPermissionWarning({
                        title: 'Sign In to Sell',
                        reason: 'Create a free account to list bikes, sprockets, and spares.',
                        actionLabel: 'Sign In / Register',
                        onAction: handleSignOut,
                      });
                    } else {
                      if (listingWriteInProgress.current) return;
                      if (creatingListing) resetListingForm();
                      else {
                        resetListingForm();
                        setCreatingListing(true);
                      }
                    }
                  }}
                  disabled={postingListing}
                >
                  <Text style={styles.smallOrangeBtnText}>
                    {creatingListing ? 'Cancel' : '+ Sell Item'}
                  </Text>
                </TouchableOpacity>
              </View>

              {creatingListing && (
                <View style={[styles.card, styles.cardHighlight]}>
                  <Text style={styles.cardTag}>{editingListing ? 'EDIT YOUR LISTING' : 'LIST AN ITEM FOR SALE'}</Text>
                  <Text style={styles.label}>Item Title</Text>
                  <TextInput accessibilityLabel="Item title" keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="e.g. Custom CS Frame / 17T Sprocket"
                    placeholderTextColor={BRAND.muted}
                    value={itemTitle}
                    onChangeText={setItemTitle}
                  />
                  <Text style={styles.label}>Price</Text>
                  <TextInput accessibilityLabel="Price" keyboardAppearance={mode}
                    style={styles.input}
                    placeholder="e.g. £150 or Offers"
                    placeholderTextColor={BRAND.muted}
                    value={itemPrice}
                    onChangeText={setItemPrice}
                  />
                  <Text style={styles.label}>Condition</Text>
                  <SearchPicker label="Condition" selected={itemCondition} options={ITEM_CONDITIONS.map(c=>({id:c,label:c}))} onSelect={setItemCondition} />
                  <Text style={styles.label}>Description</Text>
                  <TextInput accessibilityLabel="Listing description" keyboardAppearance={mode}
                    style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                    placeholder="Include frame size, gear ratio, track collection info..."
                    placeholderTextColor={BRAND.muted}
                    multiline
                    value={itemDescription}
                    onChangeText={setItemDescription}
                  />
                  <Text style={styles.cardSub}>Do not include contact details in the title, price, description or photos.</Text>
                  {!editingListing ? (
                    <>
                      <Text style={styles.label}>Contact details (optional, members only)</Text>
                      <TextInput accessibilityLabel="Private contact details" keyboardAppearance={mode}
                        style={styles.input}
                        placeholder="Phone, email or preferred contact method"
                        placeholderTextColor={BRAND.muted}
                        value={itemContact}
                        onChangeText={setItemContact}
                        maxLength={300}
                        autoCapitalize="none"
                      />
                      <Text style={styles.cardSub}>Only signed-in members can see this box. You can leave it blank and use the comments instead.</Text>
                    </>
                  ) : (
                    <Text style={styles.cardSub}>Your private contact details are unchanged. You can edit or remove them on the listing detail screen.</Text>
                  )}
                  {access.photos&&<Text style={styles.cardSub}>Open the saved listing to submit new photos for review.</Text>}
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleCreateMarketplaceListing}
                    disabled={postingListing}
                  >
                    {postingListing ? (
                      <ActivityIndicator color={BRAND.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>{editingListing ? 'Save Changes' : 'Publish Listing'}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              <TextInput accessibilityLabel="Search Marketplace" placeholder="Search listings"
                placeholderTextColor={BRAND.muted} style={styles.input} value={marketplaceSearch}
                onChangeText={value=>{setMarketplaceSearch(value);setMarketplaceLimit(marketplacePageSize);}} returnKeyType="search" keyboardAppearance={mode} />
              {!!marketplaceSearch && <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
                onPress={() => {setMarketplaceSearch('');setMarketplaceLimit(marketplacePageSize);}}><Text style={styles.backBtnText}>Clear search</Text></TouchableOpacity>}
              <View style={[styles.rolePickRow, { marginBottom: 14 }]}>
                {[
                  { key: 'available', label: `For Sale (${listings.filter((l) => !l.is_sold).length})` },
                  { key: 'all', label: 'All' },
                  { key: 'sold', label: 'Sold' },
                ].map((tab) => (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.chip, marketplaceFilter === tab.key && styles.chipSelected]}
                    accessibilityRole="button" accessibilityState={{selected:marketplaceFilter===tab.key}}
                    onPress={() => {selectHaptic(hapticsEnabled);setMarketplaceFilter(tab.key);setMarketplaceLimit(marketplacePageSize);}}
                  >
                    <Text style={styles.chipText}>{marketplaceFilter===tab.key?'✓ ':''}{tab.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {!filteredListings.length&&<ListFeedback state={listRead.marketplace} label="Marketplace"
                empty={marketplaceSearch.trim()?'No listings match your search and filter.':
                  marketplaceFilter==='sold'?'No sold listings.':marketplaceFilter==='available'?'Nothing is listed for sale.':'No Marketplace listings yet.'}
                onRetry={fetchMarketplaceListings}/>}
              {filteredListings.slice(0,marketplaceLimit).map(item=>{
                const photos=item.image_urls||[];
                const seller=getAuthorInfo(item.seller_id);
                const isOwner=activeUserId===item.seller_id||isGlobalAdmin;
                return <View key={item.id} style={styles.card}>
                  <TouchableOpacity accessibilityRole="button"
                    accessibilityLabel={[item.title,item.price,item.is_sold?'Sold':'For sale','Seller '+seller.name].filter(Boolean).join(', ')}
                    accessibilityHint="Opens listing details" onPress={()=>openListingDetail(item)} activeOpacity={0.82}>
                    <MarketplacePreview uri={photos[0]}/>
                    <View style={[styles.rowBetween,{flexWrap:'wrap',gap:8}]}>
                      <View style={styles.priceBadge}><Text style={styles.priceBadgeText}>{item.price}</Text></View>
                      {item.is_sold?<View style={styles.soldBadge}><Text style={styles.soldBadgeText}>SOLD</Text></View>:
                        <Text style={styles.cardTag}>{item.condition?.toUpperCase()}</Text>}
                    </View>
                    <Text style={[styles.cardTitle,{marginTop:4,marginBottom:6,fontSize:19}]}>{item.title}</Text>
                    {photos.length>1&&<Text style={styles.cardSub}>{photos.length} photos in listing details</Text>}
                    <Text style={styles.cardSub} numberOfLines={fontScale>1.25?undefined:2}>{item.description}</Text>
                    <View style={[styles.rowBetween,{flexWrap:'wrap',gap:8,marginTop:8}]}>
                      <Text style={styles.cardSub}>Seller · {seller.name}</Text>
                      <Text style={styles.backBtnText}>View details →</Text>
                    </View>
                  </TouchableOpacity>
                  <View style={[styles.rolePickRow,{marginTop:8}]}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Share '+item.title} style={styles.chip}
                      onPress={()=>handleShareLink(`${item.title} (${item.price})`,`${item.condition||''} • CS Marketplace`,`marketplace/${item.id}`)}>
                      <Text style={styles.chipText}>Share</Text>
                    </TouchableOpacity>
                    {isOwner&&<TouchableOpacity accessibilityRole="button"
                      accessibilityLabel={(item.is_sold?'Relist ':'Mark as sold ')+item.title}
                      style={styles.chip} onPress={()=>toggleListingSoldStatus(item)}>
                      <Text style={styles.chipText}>{item.is_sold?'Relist as available':'Mark as sold'}</Text>
                    </TouchableOpacity>}
                  </View>
                </View>;
              })}
              {filteredListings.length>marketplaceLimit&&<View>
                <Text style={styles.cardSub}>Showing {marketplaceLimit} of {filteredListings.length} matching listings</Text>
                <TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn}
                  onPress={()=>setMarketplaceLimit(limit=>limit+marketplacePageSize)}>
                  <Text style={styles.manageClubBtnText}>Load more listings</Text>
                </TouchableOpacity>
              </View>}

            </View>
          )}

          {activeSection === 'marketplace' && marketOpen && selectedListing && (
            <View>
              <View style={styles.rowBetween}>
                <TouchableOpacity style={styles.backBtn} onPress={exitListing}>
                  <Text style={styles.backBtnText}>← Back to CS Marketplace</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallOrangeBtn}
                  onPress={() =>
                    handleShareLink(
                      `${selectedListing.title} (${selectedListing.price})`,
                      `${selectedListing.condition} • CS Marketplace`,
                      `marketplace/${selectedListing.id}`
                    )
                  }
                >
                  <Text style={styles.smallOrangeBtnText}>🔗 Share</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.priceBadge}>
                    <Text style={styles.priceBadgeText}>{selectedListing.price}</Text>
                  </View>
                  {selectedListing.is_sold ? (
                    <View style={styles.soldBadge}>
                      <Text style={styles.soldBadgeText}>SOLD</Text>
                    </View>
                  ) : (
                    <Text style={styles.cardTag}>{selectedListing.condition.toUpperCase()}</Text>
                  )}
                </View>
                <Text style={[styles.sectionTitle, { marginTop: 10, marginBottom: 6 }]}>
                  {selectedListing.title}
                </Text>
                {(selectedListing.image_urls || []).length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={selectedListing.image_urls.length>1} style={{ marginVertical: 10 }}>
                    {selectedListing.image_urls.map((url, idx) => (
                      <Image
                        key={`${url}-${idx}`}
                        source={{ uri: url }}
                        accessibilityLabel={selectedListing.title+', photo '+(idx+1)+' of '+selectedListing.image_urls.length}
                        style={[styles.marketplaceDetailImage,{width:Math.min(width-72,600),marginRight:10}]}
                      />
                    ))}
                  </ScrollView>
                )}
                <Text style={[styles.postBody, { marginTop: 8 }]}>{selectedListing.description}</Text>
                {access.photos&&<Media key={selectedListing.id} purpose="listing" subject={selectedListing.id} upload={selectedListing.seller_id===activeUserId}/>}

                {(() => {
                  const seller = getAuthorInfo(selectedListing.seller_id);
                  const isSeller = session?.user?.id === selectedListing.seller_id;
                  const isOwner = isSeller || isGlobalAdmin;
                  return (
                    <View style={styles.secretaryBox}>
                      <Text style={styles.cardTag}>SELLER</Text>
                      <Text style={styles.membershipClub}>{seller.name}</Text>
                      {session?.user?.id && !isGuest && (
                        <>
                          {listingContact?.listing_id === selectedListing.id && (
                            <Text style={styles.postBody}>Contact: {listingContact.contact}</Text>
                          )}
                          {isSeller && (
                            <>
                              <Text style={styles.label}>Your optional member-only contact details</Text>
                              <TextInput keyboardAppearance={mode}
                                style={styles.input}
                                value={contactDraft}
                                onChangeText={setContactDraft}
                                maxLength={300}
                                autoCapitalize="none"
                                placeholder="Leave blank to remove contact details"
                                placeholderTextColor={BRAND.muted}
                                editable={!loadingListingDetail && !savingListingContact}
                              />
                              <TouchableOpacity style={styles.manageClubBtn} onPress={saveListingContact} disabled={loadingListingDetail || savingListingContact || deletingListing}>
                                <Text style={styles.manageClubBtnText}>{savingListingContact ? 'Saving...' : 'Save contact details'}</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={styles.primaryBtn} onPress={() => beginEditListing(selectedListing)} disabled={savingListingContact || deletingListing || postingListing}>
                                <Text style={styles.primaryBtnText}>Edit Listing</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.manageClubBtn, { borderColor: BRAND.red, marginTop: 8 }]} onPress={() => confirmDeleteListing(selectedListing)} disabled={savingListingContact || deletingListing || postingListing}>
                                <Text style={[styles.manageClubBtnText, { color: BRAND.red }]}>{deletingListing ? 'Deleting...' : 'Delete Listing'}</Text>
                              </TouchableOpacity>
                            </>
                          )}
                        </>
                      )}
                      {!isGuest && selectedListing.seller_id !== session?.user?.id && (
                        <TouchableOpacity
                          style={{ marginTop: 12 }}
                          onPress={() =>
                            setReportTarget({
                              type: 'marketplace_listing',
                              id: selectedListing.id,
                              authorId: selectedListing.seller_id,
                              preview: selectedListing.title,
                            })
                          }
                        >
                          <Text style={styles.cardSub}>⚑ Report this listing</Text>
                        </TouchableOpacity>
                      )}
                      {isOwner && (
                        <TouchableOpacity
                          style={[styles.primaryBtn, selectedListing.is_sold && { backgroundColor: BRAND.solidGreen }]}
                          onPress={() => toggleListingSoldStatus(selectedListing)}
                          disabled={deletingListing || postingListing}
                        >
                          <Text style={styles.primaryBtnText}>
                            {selectedListing.is_sold ? '↺ Relist as Available' : '✓ Mark as Sold'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })()}
              </View>

              <Text style={styles.sectionTitle} accessibilityRole="header">Questions & Offers{session?.user?.id && !isGuest ? ' (' + visibleListingComments.length + ')' : ''}</Text>
              {session?.user?.id && !isGuest && loadingListingDetail && <ActivityIndicator color={BRAND.orange} />}
              {session?.user?.id && !isGuest && visibleListingComments.map((c) => (
                <View key={c.id} style={styles.card}>
                  <Text style={styles.postAuthor}>{getAuthorInfo(c.author_id).name}</Text>
                  <Text style={[styles.postBody, { marginTop: 4 }]}>{c.body}</Text>
                  {!isGuest && (
                    <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                      {c.author_id !== session?.user?.id && (
                        <TouchableOpacity
                          onPress={() =>
                            setReportTarget({
                              type: 'marketplace_comment',
                              id: c.id,
                              authorId: c.author_id,
                              preview: c.body,
                            })
                          }
                        >
                          <Text style={styles.cardSub}>⚑ Report</Text>
                        </TouchableOpacity>
                      )}
                      {(c.author_id === session?.user?.id || isGlobalAdmin) && (
                        <TouchableOpacity onPress={() => handleDeleteListingComment(c)}>
                          <Text style={styles.cardSub}>Delete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              ))}

              <View style={styles.card}>
                {isGuest || !session?.user?.id ? (
                  <TouchableOpacity onPress={handleSignOut}>
                    <Text style={styles.lockedText}>🔒 Sign up or sign in to see comments, seller contact details and ask a question.</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TextInput keyboardAppearance={mode}
                      style={styles.input}
                      placeholder="Ask a question or leave an offer..."
                      placeholderTextColor={BRAND.muted}
                      value={newListingComment}
                      onChangeText={setNewListingComment}
                    />
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={handleSendListingComment}
                      disabled={sendingListingComment}
                    >
                      <Text style={styles.primaryBtnText}>Post Question</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}

          {/* SECTION 6: DISCUSSIONS WITH EMOJI REACTIONS & THREADED REPLIES */}
          {activeSection==='forums'&&!forumOpen&&(!junior||!access.community)&&<Text style={styles.cardSub}>{adult?'Discussions are currently closed.':'Discussions require an eligible adult account.'}</Text>}
          {activeSection==='forums'&&junior&&access.community&&selectedChannel&&
            <JuniorSpace photos={access.photos} club={selectedChannel.scope==='club'} key={selectedChannel.id} channel={selectedChannel.id} report={setReportTarget} back={()=>setSelectedChannel(null)}/>}
          {activeSection === 'forums' && forumOpen && !selectedChannel && (
            <View>
              <Text style={styles.sectionTitle} accessibilityRole="header">Discussions</Text>
              {visibleChannels.map((ch) => {
                const locked = !canAccessChannel(ch);
                return (
                  <TouchableOpacity
                    key={ch.id}
                    style={[styles.card, locked && { opacity: 0.7 }]}
                    onPress={() => openChannel(ch)}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTag}>
                        {ch.scope.toUpperCase()} {ch.region_name ? `• ${ch.region_name}` : ''}
                      </Text>
                      {locked && <Text style={styles.lockedTag}>PENDING / LOCKED</Text>}
                    </View>
                    <Text style={styles.cardTitle}>{ch.title}</Text>
                    <Text style={styles.cardSub}>
                      {locked ? 'Awaiting Club approval' : 'Tap to view feed & posts →'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {activeSection === 'forums' && forumOpen && selectedChannel && !canAccessChannel(selectedChannel) && (
            <TouchableOpacity style={styles.card} onPress={() => navigateToSection('forums')}>
              <Text style={styles.cardTitle}>Club members only</Text>
              <Text style={styles.backBtnText}>← Back to Discussions</Text>
            </TouchableOpacity>
          )}

          {activeSection === 'forums' && forumOpen && selectedChannel && canAccessChannel(selectedChannel) && !selectedThread && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => navigateToSection('forums')}>
                <Text style={styles.backBtnText}>← Back to Channels</Text>
              </TouchableOpacity>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle} accessibilityRole="header">{selectedChannel.title}</Text>
                <TouchableOpacity
                  style={styles.smallOrangeBtn}
                  onPress={() =>
                    isGuest
                      ? showPermissionWarning({
                          title: 'Sign In to Post',
                          reason: 'Sign in with a free account to create a post.',
                          actionLabel: 'Sign In / Register',
                          onAction: handleSignOut,
                        })
                      : setCreatingThread(!creatingThread)
                  }
                >
                  <Text style={styles.smallOrangeBtnText}>
                    {creatingThread ? 'Cancel' : '+ Create Post'}
                  </Text>
                </TouchableOpacity>
              </View>

              {creatingThread && (
                <View style={[styles.card, styles.cardHighlight]}>
                  <Text style={styles.cardTag}>NEW FEED POST</Text>
                  <TextInput accessibilityLabel="Discussion title" keyboardAppearance={mode}
                    style={[styles.input, { marginTop: 8 }]}
                    placeholder="Post headline..."
                    placeholderTextColor={BRAND.muted}
                    value={newThreadTitle}
                    onChangeText={setNewThreadTitle}
                  />
                  <TextInput accessibilityLabel="First discussion message" keyboardAppearance={mode}
                    style={[styles.input, { minHeight: 80, textAlignVertical: 'top', marginTop: 10 }]}
                    placeholder="What's happening in Cycle Speedway?"
                    placeholderTextColor={BRAND.muted}
                    multiline
                    value={newThreadFirstPost}
                    onChangeText={setNewThreadFirstPost}
                  />
                  {access.photos && selectedChannel.scope === 'club' && <Text style={styles.cardSub}>After publishing, open your discussion to submit a photo for review.</Text>}
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateThread}>
                    <Text style={styles.primaryBtnText}>Publish Post</Text>
                  </TouchableOpacity>
                </View>
              )}

              {!visibleThreads.length&&<ListFeedback state={threadsRead} label="Discussions"
                onRetry={()=>openChannel(selectedChannel)} empty="No visible discussions in this channel."/>}
              {visibleThreads.map((thread) => {
                const author = getAuthorInfo(thread.author_id);
                const rxForThread = threadReactions.filter((r) => r.thread_id === thread.id);
                const commentCount = threadCommentCounts[thread.id] || 0;
                const activeUserId = session?.user?.id;

                return (
                  <View key={thread.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={styles.postAuthor}>{author.name}</Text>
                        <Text style={styles.cardSub}>
                          {selectedChannel.title} • {dateTimeLabel(thread.created_at,clock.zone)}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          handleShareLink(
                            selectedChannel.scope === 'club' ? 'Club discussion on SevenThree Hub' : thread.title,
                            selectedChannel.scope === 'club' ? '' : `Post by ${author.name} in ${selectedChannel.title}`,
                            `thread/${thread.id}`
                          )
                        }
                      >
                        <Text style={styles.backBtnText}>🔗 Share</Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity activeOpacity={0.85} onPress={() => openThread(thread)}>
                      <Text style={[styles.cardTitle, { marginTop: 10 }]}>{thread.title}</Text>
                    </TouchableOpacity>

                    <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: BRAND.border }]}>
                      <Text style={styles.cardSub}>
                        {rxForThread.length} {rxForThread.length === 1 ? 'reaction' : 'reactions'}
                      </Text>
                      <TouchableOpacity onPress={() => openThread(thread)}>
                        <Text style={styles.cardSub}>
                          {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {!isGuest && thread.author_id !== activeUserId && (
                      <TouchableOpacity
                        style={{ marginTop: 8 }}
                        onPress={() =>
                          setReportTarget({
                            type: 'forum_thread',
                            id: thread.id,
                            authorId: thread.author_id,
                            preview: thread.title,
                          })
                        }
                      >
                        <Text style={styles.cardSub}>⚑ Report</Text>
                      </TouchableOpacity>
                    )}

                    <View style={[styles.rolePickRow, { marginTop: 10, justifyContent: 'space-between' }]}>
                      {REACTION_EMOJIS.map((rt) => {
                        const count = rxForThread.filter((r) => r.reaction_type === rt.key).length;
                        const activeByMe = activeUserId
                          ? rxForThread.some(
                              (r) => r.reaction_type === rt.key && r.user_id === activeUserId
                            )
                          : false;
                        return (
                          <TouchableOpacity
                            key={rt.key}
                            style={[styles.chip, activeByMe && styles.chipSelected, { paddingHorizontal: 10 }]}
                            accessibilityRole="button" accessibilityState={{selected:activeByMe}}
                            accessibilityLabel={rt.label+', '+count+' reactions'}
                            onPress={() => toggleThreadReaction(thread.id, rt.key)}
                          >
                            <Text style={styles.chipText}>
                              {rt.emoji} {count > 0 ? count : ''}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                      <TouchableOpacity
                        style={[styles.chip, { paddingHorizontal: 12 }]}
                        onPress={() => openThread(thread)}
                      >
                        <Text style={styles.chipText}>💬</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {activeSection === 'forums' && forumOpen && selectedChannel && canAccessChannel(selectedChannel) && selectedThread && (
            <View>
              <View style={styles.rowBetween}>
                <TouchableOpacity style={styles.backBtn} onPress={exitThread}>
                  <Text style={styles.backBtnText}>← Back to {selectedChannel.title}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallOrangeBtn}
                  onPress={() =>
                    handleShareLink(
                      selectedChannel.scope === 'club' ? 'Club discussion on SevenThree Hub' : selectedThread.title,
                      selectedChannel.scope === 'club' ? '' : posts[0]?.body || selectedChannel.title,
                      `thread/${selectedThread.id}`
                    )
                  }
                >
                  <Text style={styles.smallOrangeBtnText}>🔗 Share</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle} accessibilityRole="header">{selectedThread.title}</Text>
              {access.photos&&selectedChannel.scope==='club'&&<Media key={selectedThread.id} purpose="thread" subject={selectedThread.id} upload={selectedThread.author_id===activeUserId}/>}
              {!isGuest && selectedThread.author_id === session?.user?.id && (
                <TouchableOpacity style={{ marginBottom: 10 }} onPress={() => handleDeleteThread(selectedThread)}>
                  <Text style={styles.cardSub}>🗑 Delete this post</Text>
                </TouchableOpacity>
              )}

              <View style={[styles.card, { paddingVertical: 10 }]}>
                <View style={styles.rolePickRow}>
                  {REACTION_EMOJIS.map((rt) => {
                    const rxForThis = threadReactions.filter((r) => r.thread_id === selectedThread.id);
                    const count = rxForThis.filter((r) => r.reaction_type === rt.key).length;
                    const activeByMe = session?.user?.id
                      ? rxForThis.some(
                          (r) => r.reaction_type === rt.key && r.user_id === session.user.id
                        )
                      : false;
                    return (
                      <TouchableOpacity
                        key={rt.key}
                        style={[styles.chip, activeByMe && styles.chipSelected, { paddingHorizontal: 14 }]}
                        accessibilityRole="button" accessibilityState={{selected:activeByMe}}
                        accessibilityLabel={rt.label+', '+count+' reactions'}
                        onPress={() => toggleThreadReaction(selectedThread.id, rt.key)}
                      >
                        <Text style={styles.chipText}>
                          {rt.emoji} {count > 0 ? count : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {!topLevelPosts.length&&<ListFeedback state={postsRead} label="Discussion replies"
                onRetry={()=>fetchThreadPosts(selectedThread,selectedChannel)} empty="No visible posts in this discussion."/>}
              {topLevelPosts.map(post=>{
                  const original=post.id===originalPost;
                  const author=getAuthorInfo(post.author_id);
                  const childReplies=repliesByParent.get(post.id)||[];

                  return (
                    <View key={post.id} style={[styles.card, original && styles.featureCard]}>
                      {original && <Text style={styles.cardTag}>Original post</Text>}
                      <View style={[styles.rowBetween,{flexWrap:'wrap'}]}>
                        <View style={[styles.badgeContainer, { alignItems: 'center',flexShrink:1 }]}>
                          <Text style={styles.postAuthor}>{author.name}</Text>
                          <Text style={styles.cardSub}>{dateTimeLabel(post.created_at,clock.zone)}</Text>
                        </View>
                        {!isGuest && !original && (
                          <TouchableOpacity
                            accessibilityRole="button" style={styles.backBtn}
                            onPress={() =>
                              setReplyingToPost({ id: post.id, authorId: post.author_id, authorName: author.name })
                            }
                          >
                            <Text style={styles.backBtnText}>Reply</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                      <Text style={[styles.postBody, { marginTop: 6, ...(original ? { fontSize:17,lineHeight:25 } : {}) }]}>{post.body}</Text>
                      {post.image_url && <Image source={{ uri: post.image_url }} style={styles.postImage} />}
                      {!original && access.photos&&selectedChannel.scope==='club'&&<ReplyMedia subject={post.id} upload={post.author_id===activeUserId}/>}
                      {!isGuest && (
                        <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                          {post.author_id !== session?.user?.id && (
                            <TouchableOpacity
                              onPress={() =>
                                setReportTarget({
                                  type: 'forum_post',
                                  id: post.id,
                                  authorId: post.author_id,
                                  preview: post.body,
                                })
                              }
                            >
                              <Text style={styles.cardSub}>⚑ Report</Text>
                            </TouchableOpacity>
                          )}
                          {post.author_id === session?.user?.id && !original && (
                            <TouchableOpacity onPress={() => handleDeletePost(post)}>
                              <Text style={styles.cardSub}>Delete</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}

                      {childReplies.length > 0 && (
                        <View
                          style={{
                            marginTop: 10,
                            paddingLeft: 12,
                            borderLeftWidth: 2,
                            borderLeftColor: BRAND.orange,
                          }}
                        >
                          {childReplies.map((rep) => {
                            const repAuthor = getAuthorInfo(rep.author_id);
                            return (
                              <View key={rep.id} style={[styles.sectionRow,{borderLeftWidth:2,borderLeftColor:BRAND.controlBorder,paddingLeft:12}]}>
                                <Text style={[styles.postAuthor, { fontSize: 13 }]}>
                                  {repAuthor.name} <Text style={styles.cardSub}>replied</Text>
                                </Text>
                                <Text style={[styles.postBody, { fontSize: 15, marginTop: 2 }]}>
                                  {rep.body}
                                </Text>
                                {rep.image_url && (
                                  <Image source={{ uri: rep.image_url }} style={styles.postImage} />
                                )}
                                {access.photos&&selectedChannel.scope==='club'&&<ReplyMedia subject={rep.id} upload={rep.author_id===activeUserId}/>}
                                {!isGuest && (
                                  <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
                                    {rep.author_id !== session?.user?.id && (
                                      <TouchableOpacity
                                        onPress={() =>
                                          setReportTarget({
                                            type: 'forum_post',
                                            id: rep.id,
                                            authorId: rep.author_id,
                                            preview: rep.body,
                                          })
                                        }
                                      >
                                        <Text style={styles.cardSub}>⚑ Report</Text>
                                      </TouchableOpacity>
                                    )}
                                    {rep.author_id === session?.user?.id && (
                                      <TouchableOpacity onPress={() => handleDeletePost(rep)}>
                                        <Text style={styles.cardSub}>Delete</Text>
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}

              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTag}>
                    {replyingToPost
                      ? `REPLYING TO ${replyingToPost.authorName.toUpperCase()}`
                      : 'ADD A COMMENT'}
                  </Text>
                  {replyingToPost && (
                    <TouchableOpacity onPress={() => setReplyingToPost(null)}>
                      <Text style={styles.backBtnText}>✕ Cancel Reply</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {isGuest ? (
                  <TouchableOpacity onPress={handleSignOut}>
                    <Text style={styles.lockedText}>🔒 Sign in to comment</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TextInput accessibilityLabel="Reply to discussion" keyboardAppearance={mode}
                      style={[styles.input, { minHeight: 60, textAlignVertical: 'top', marginTop: 8 }]}
                      placeholder={
                        replyingToPost
                          ? `Reply to ${replyingToPost.authorName}...`
                          : 'Write a comment...'
                      }
                      placeholderTextColor={BRAND.muted}
                      multiline
                      value={replyText}
                      onChangeText={setReplyText}
                    />
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleSendReply}>
                      <Text style={styles.primaryBtnText}>
                        {replyingToPost ? 'Post Reply' : 'Post Comment'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}

          {/* SECTION 7: SETTINGS & HELP */}
          {activeSection === 'settings' && settingsSubPage === 'menu' && (
            <View>
              <Text style={styles.sectionTitle} accessibilityRole="header">Settings & Support</Text>
              <Support/>

              <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => setSettingsSubPage('profile')}>
                <View style={[styles.rowBetween,{gap:12}]}>
                  <HubIcon name="clubs" color={BRAND.accent}/>
                  <Text style={[styles.cardTitle,{flex:1}]} >Profile & Club Memberships</Text>
                  <HubIcon name="arrow" color={BRAND.muted} size={18}/>
                </View>
                <Text style={styles.cardSub}>Update your name, roles, and club requests.</Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => setSettingsSubPage('notifications')}>
                <View style={[styles.rowBetween,{gap:12}]}>
                  <HubIcon name="alert" color={BRAND.accent}/>
                  <Text style={[styles.cardTitle,{flex:1}]} >Push Notifications</Text>
                  <HubIcon name="arrow" color={BRAND.muted} size={18}/>
                </View>
                <Text style={styles.cardSub}>Manage phone alerts for announcements, sessions, and requests.</Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => setSettingsSubPage('help')}>
                <View style={[styles.rowBetween,{gap:12}]}>
                  <HubIcon name="chat" color={BRAND.accent}/>
                  <Text style={[styles.cardTitle,{flex:1}]} >Help, Suggestions & Support</Text>
                  <HubIcon name="arrow" color={BRAND.muted} size={18}/>
                </View>
                <Text style={styles.cardSub}>FAQs, send app suggestions, or support SevenThree Hub upkeep.</Text>
              </TouchableOpacity>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Appearance & feedback</Text>
                <View style={{marginTop:14}}><AppearancePicker /></View>
                <View style={styles.settingSwitchRow}>
                  <View style={{flex:1,paddingRight:10}}><Text style={styles.membershipClub}>Glass effects</Text><Text style={styles.cardSub}>Translucent navigation where supported. Respects reduced transparency.</Text></View>
                  <Switch accessibilityLabel="Glass effects" value={glassEnabled} onValueChange={setGlassEnabled} trackColor={{false:BRAND.switchOff,true:BRAND.orange}} thumbColor={BRAND.onSolid}/>
                </View>
                <View style={styles.settingSwitchRow}>
                  <View style={{flex:1,paddingRight:10}}><Text style={styles.membershipClub}>Haptic feedback</Text><Text style={styles.cardSub}>Subtle tactile feedback for navigation and selections on supported devices.</Text></View>
                  <Switch accessibilityLabel="Haptic feedback" value={hapticsEnabled} onValueChange={v=>{setHapticsEnabled(v);if(v)selectHaptic(true);}} trackColor={{false:BRAND.switchOff,true:BRAND.orange}} thumbColor={BRAND.onSolid}/>
                </View>
              </View>
              <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={() => setSettingsSubPage('privacy')}>
                <View style={[styles.rowBetween,{gap:12}]}>
                  <HubIcon name="admin" color={BRAND.accent}/>
                  <Text style={[styles.cardTitle,{flex:1}]} >Privacy Notice & Governance</Text>
                  <HubIcon name="arrow" color={BRAND.muted} size={18}/>
                </View>
                <Text style={styles.cardSub}>Privacy notice, terms of use, and safeguarding.</Text>
              </TouchableOpacity>

              {!isGuest && (
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: BRAND.surfaceElevated, marginTop: 10,borderWidth:1,borderColor:BRAND.border }]}
                  onPress={handleSignOut}
                >
                  <Text style={[styles.primaryBtnText,{color:BRAND.white}]}>Sign Out</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {activeSection === 'settings' && settingsSubPage === 'privacy' && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSettingsSubPage('menu')}>
                <Text style={styles.backBtnText}>← Back to Settings</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">Privacy Notice</Text>
              <View style={styles.card}>
                <LegalText sections={PRIVACY_SECTIONS} />
              </View>
              <Text style={styles.sectionTitle} accessibilityRole="header">Terms of Use</Text>
              <View style={styles.card}>
                <LegalText sections={TERMS_SECTIONS} />
              </View>
            </View>
          )}

          {activeSection === 'settings' && settingsSubPage === 'profile' && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSettingsSubPage('menu')}>
                <Text style={styles.backBtnText}>← Back to Settings</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">Profile & Club Memberships</Text>
              {access.photos&&activeUserId&&<Media purpose="profile" subject={activeUserId} upload/>}
              {isGuest ? (
                <View style={styles.card}>
                  <Text style={styles.cardSub}>Sign in or register to manage your profile.</Text>
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleSignOut}>
                    <Text style={styles.primaryBtnText}>Sign In / Register</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={styles.card}>
                    <Text style={styles.label}>Display Name</Text>
                    <TextInput keyboardAppearance={mode}
                      style={styles.input}
                      accessibilityLabel="Display name"
                      maxLength={100}
                      value={editFullName}
                      onChangeText={setEditFullName}
                      placeholderTextColor={BRAND.muted}
                    />
                    {!!userProfile?.name_change_available_at && Date.parse(userProfile.name_change_available_at)>nowMs &&
                      <Text style={styles.cardSub}>You can next change your name on {dateTimeLabel(userProfile.name_change_available_at,clock.zone,true)}.</Text>}
                    <TouchableOpacity
                      style={[styles.smallOrangeBtn, { alignSelf: 'flex-start', marginTop: 10 }]}
                      disabled={savingSettings}
                      onPress={handleSaveUserSettings}
                    >
                      <Text style={styles.smallOrangeBtnText}>Save Name</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.label}>General Role(s):</Text>
                    <View style={styles.rolePickRow}>
                      {['spectator', 'rider', 'volunteer'].map((r) => {
                        const active = (userProfile?.base_roles || []).includes(r);
                        return (
                          <TouchableOpacity
                            key={r}
                            style={[styles.chip, active && styles.chipSelected]}
                            onPress={() => toggleSelfBaseRole(r)}
                          >
                            <Text style={styles.chipText}>
                              {active ? `✓ ${r.toUpperCase()}` : `+ ${r.toUpperCase()}`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {['approved','pending'].map(status=>{
                      const rows=userClubMemberships.filter(row=>row.status===status && row.club_id);
                      return <View key={status} style={{marginTop:16}}>
                        <Text accessibilityRole="header" style={styles.cardTitle}>{status==='approved'?'My Clubs':'Pending Applications'}</Text>
                        {!rows.length && <Text style={styles.cardSub}>{status==='approved'?'No approved memberships yet.':'No pending applications.'}</Text>}
                        {rows.map(row=>{
                          const club=clubs.find(c=>c.id===row.club_id);
                          const pending=status==='pending';
                          const locked=row.roles?.some(role=>['manager','club_secretary'].includes(role));
                          return <View key={row.id} style={styles.adminMemberBox}>
                            <View style={styles.rowBetween}>
                              <ClubBadge name={club?.name||'Club'} logoUrl={clubLogoUrl(row.club_id)} size={42}/>
                              <Text style={[styles.cardTitle,{flex:1,marginLeft:10}]}>{club?.name||'Club unavailable'}</Text>
                            </View>
                            <Text style={styles.cardSub}>{pending?'Pending':['Approved',...(row.roles||[]).filter(role=>role!=='admin').map(role=>role.replaceAll('_',' '))].join(' · ')}</Text>
                            {!locked && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>Alert.alert(
                              pending?'Withdraw application?':'Leave this club?',club?.name,[{text:'Keep',style:'cancel'},
                              {text:pending?'Withdraw':'Leave',style:'destructive',onPress:()=>toggleUserClubMembership(row.club_id)}])}>
                              <Text style={styles.backBtnText}>{pending?'Withdraw application':'Leave club'}</Text>
                            </TouchableOpacity>}
                          </View>;
                        })}
                      </View>;
                    })}
                    <Text accessibilityRole="header" style={styles.cardTitle}>Find a Club</Text>
                    <SearchPicker label="Search by club, country or region" selected=""
                      options={clubs.filter(c=>!userClubMemberships.some(row=>row.club_id===c.id)).map(c=>({
                        id:c.id,label:[c.name,c.country,c.region].filter(Boolean).join(' · ')}))}
                      onSelect={id=>Alert.alert('Join '+clubs.find(c=>c.id===id)?.name+'?',isGlobalAdmin?'Add this membership.':'Send an application to the club.',[
                        {text:'Cancel',style:'cancel'},{text:isGlobalAdmin?'Join':'Apply',onPress:()=>toggleUserClubMembership(id)}])}/>
                  </View>
                  <View style={styles.card}>
                    <Text style={styles.cardTag}>BLOCKED MEMBERS</Text>
                    {blockedUserIds.length === 0 ? (
                      <Text style={[styles.cardSub, { marginTop: 6 }]}>You have not blocked anyone.</Text>
                    ) : (
                      blockedUserIds.map((id) => (
                        <View key={id} style={[styles.rowBetween, { marginTop: 8 }]}>
                          <Text style={styles.membershipClub}>{getAuthorInfo(id).name}</Text>
                          <TouchableOpacity onPress={() => unblockUser(id)}>
                            <Text style={styles.backBtnText}>Unblock</Text>
                          </TouchableOpacity>
                        </View>
                      ))
                    )}
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTag}>DELETE ACCOUNT</Text>
                    <Text style={[styles.cardSub, { marginTop: 6 }]}>
                      Permanently removes your profile, posts, comments, listings, memberships and photos.
                      This cannot be undone.
                    </Text>
                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: BRAND.red }]}
                      onPress={handleDeleteAccount}
                      disabled={deletingAccount}
                    >
                      {deletingAccount ? (
                        <ActivityIndicator color={BRAND.white} />
                      ) : (
                        <Text style={styles.primaryBtnText}>Delete My Account</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          )}

          {activeSection === 'settings' && settingsSubPage === 'notifications' && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSettingsSubPage('menu')}>
                <Text style={styles.backBtnText}>← Back to Settings</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">Notification Settings</Text>
              {!isGuest && (
                <View style={styles.card}>
                  <View style={[styles.settingSwitchRow, { borderTopWidth: 0, paddingTop: 4, marginTop: 4 }]}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.membershipClub}>Club Announcements</Text>
                      <Text style={styles.cardSub}>Alerts posted to your role(s) by Club Leaders.</Text>
                    </View>
                    <Switch
                      value={userProfile?.notify_announcements !== false}
                      onValueChange={(val) => toggleNotificationPreference('notify_announcements', val)}
                      trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                      thumbColor={BRAND.onSolid}
                    />
                  </View>
                  <View style={styles.settingSwitchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.membershipClub}>Training & Match Push Alerts</Text>
                      <Text style={styles.cardSub}>Notifications for Going / Not Going roll-calls.</Text>
                    </View>
                    <Switch
                      value={userProfile?.notify_events !== false}
                      onValueChange={(val) => toggleNotificationPreference('notify_events', val)}
                      trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                      thumbColor={BRAND.onSolid}
                    />
                  </View>
                  <View style={styles.settingSwitchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.membershipClub}>Club Join Request Alerts</Text>
                      <Text style={styles.cardSub}>Notifications when someone requests to join your club.</Text>
                    </View>
                    <Switch
                      value={userProfile?.notify_joins !== false}
                      onValueChange={(val) => toggleNotificationPreference('notify_joins', val)}
                      trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                      thumbColor={BRAND.onSolid}
                    />
                  </View>
                  <View style={styles.settingSwitchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.membershipClub}>Marketplace Alerts</Text>
                      <Text style={styles.cardSub}>Notify me when another member comments on my listing.</Text>
                    </View>
                    <Switch
                      value={userProfile?.notify_marketplace !== false}
                      onValueChange={(val) => toggleNotificationPreference('notify_marketplace', val)}
                      trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                      thumbColor={BRAND.onSolid}
                    />
                  </View>
                  <View style={styles.settingSwitchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.membershipClub}>Match Reminders</Text>
                      <Text style={styles.cardSub}>
                        A reminder the day before and 2 hours before any fixture or session you have marked Going. Set on this phone only.
                      </Text>
                    </View>
                    <Switch
                      value={matchRemindersOn}
                      onValueChange={toggleMatchReminders}
                      trackColor={{ false: BRAND.switchOff, true: BRAND.orange }}
                      thumbColor={BRAND.onSolid}
                    />
                  </View>
                </View>
              )}
            </View>
          )}

          {activeSection === 'settings' && settingsSubPage === 'help' && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={() => setSettingsSubPage('menu')}>
                <Text style={styles.backBtnText}>← Back to Settings</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">Help, Suggestions & Support</Text>
              {!isGuest&&<CaseReceipts/>}

              <View style={[styles.card, styles.cardHighlight]}>
                <Text style={styles.cardTag}>💡 APP SUGGESTIONS & IDEAS</Text>
                <Text style={styles.cardTitle}>Help Shape SevenThree Hub</Text>
                <Text style={styles.cardSub}>
                  Got an idea for a new feature, league table, or improvement? Submit it right here inside the app.
                </Text>
                <TextInput accessibilityLabel="Feedback" keyboardAppearance={mode}
                  style={[styles.input, { minHeight: 80, textAlignVertical: 'top', marginTop: 10 }]}
                  placeholder="Write your suggestion..."
                  placeholderTextColor={BRAND.muted}
                  multiline
                  value={suggestionText}
                  onChangeText={setSuggestionText}
                  maxLength={2000}
                />
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleSubmitSuggestion}
                  disabled={sendingSuggestion}
                >
                  {sendingSuggestion ? (
                    <ActivityIndicator color={BRAND.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Send Suggestion</Text>
                  )}
                </TouchableOpacity>
              </View>

              {DONATION_PAGE && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Support SevenThree Hub</Text>
                  <Text style={styles.cardSub}>Optional donations help cover the app’s running costs.</Text>
                  <TouchableOpacity
                    accessibilityRole="link"
                    style={[styles.manageClubBtn, { marginTop: 12 }]}
                    onPress={handleDonatePress}
                  >
                    <Text style={styles.manageClubBtnText}>Open donation page ↗</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.cardTag}>DIRECT CONTACT</Text>
                <Text style={styles.cardTitle}>Need Help or Club Verification?</Text>
                <Text style={styles.cardSub}>Email SevenThree Hub directly at {SUPPORT_EMAIL}.</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={()=>contactSupport()}>
                  <Text style={styles.primaryBtnText}>✉️ Email {SUPPORT_EMAIL}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {activeSection==='moderation'&&canModerate&&!isGuest&&(<View><Text style={styles.sectionTitle} accessibilityRole="header">Moderation</Text><CaseReview reports={adminReports} refresh={fetchAdminReports} platform={hasGrant('moderate_content')}/></View>)}
          {activeSection==='delegated_admin' && !isGuest && <View>
            <Text accessibilityRole="header" style={styles.sectionTitle}>My admin tools</Text>
            <ClubAdminButton onPress={fetchAdminGrants}>Refresh permissions</ClubAdminButton>
            {!ownGrants.length && <Text style={styles.cardSub}>You currently have no active delegated permissions.</Text>}
            {tool && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={returnToTools}>
              <Text style={styles.backBtnText}>← My admin tools</Text></TouchableOpacity>}
            {ownGrants.filter(g=>!tool || g.id===tool.id).map(grant=>{
              const scope=grant.scope_type==='global'?'All scopes':
                clubs.find(club=>club.id===grant.scope_value)?.name ||
                leagueCatalog.find(league=>league.id===grant.scope_value)?.name ||
                (grant.scope_type==='region'?grant.scope_value:'Assigned records');
              const destination=grant.permission==='manage_fixtures' ? 'hub' :
                {manage_standings:'standings',manage_members:'my_clubs',manage_clubs:'directory',send_notifications:'my_clubs',
                  manage_featured_content:'manage_featured',moderate_content:'moderation',post_news:'news'}[grant.permission];
              return <View key={grant.id} style={styles.card}>
                <Text style={styles.cardTitle}>{GRANT_OPTIONS.find(option=>option.id===grant.permission)?.label || grant.permission.replaceAll('_',' ')}</Text>
                <Text style={styles.cardSub}>{scope}</Text>
                {!tool && !!destination && <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
                  onPress={()=>{
                    if(!['manage_fixtures','manage_standings'].includes(grant.permission)) return navigateToSection(destination);
                    setEditingFixtureDetails(null);setFilters({});setToolId(grant.id);
                    mainScroll.current?.scrollTo({y:0,animated:false});
                  }}><Text style={styles.backBtnText}>Open tools →</Text></TouchableOpacity>}
              </View>;
            })}
            {tool?.permission==='manage_fixtures' && (managedFixture ? <>
              <TouchableOpacity style={styles.backBtn} accessibilityRole="button" onPress={()=>setEditingFixtureDetails(null)}>
                <Text style={styles.backBtnText}>Cancel and return to fixtures</Text></TouchableOpacity>
              {renderScheduleForm({allowClubPick:true,allowTrainingToggle:false})}
              {renderScorekeepers(managedFixture)}
            </> : <>
              <View style={styles.card}>
                <Text style={styles.cardSub}>Edit fixtures and assign scorekeepers within this responsibility.</Text>
                {[['competition','Competition',managedFixtures.map(e=>e.competition)],
                  ['date','Track date',managedFixtures.map(e=>trackDateKey(e))],
                  ['status','Status',['Upcoming','Live','Past']]].map(([key,label,values])=>
                  <SearchPicker key={key} label={label} selected={filters[key]||''}
                    options={[{id:'',label:'All'},...Array.from(new Set(values.filter(Boolean))).sort().map(id=>({id,label:id}))]}
                    onSelect={value=>setFilters(current=>({...current,[key]:value}))}/>)}
              </View>
              {!filteredFixtures.length && <Text style={styles.cardSub}>No authorised fixtures match these filters.</Text>}
              {filteredFixtures.map(event=><TouchableOpacity key={event.id} style={styles.card} accessibilityRole="button"
                onPress={()=>{beginEditFixture(event);mainScroll.current?.scrollTo({y:0,animated:false});}}>
                <Text style={styles.cardTitle}>{event.title}</Text>
                <Text style={styles.cardSub}>{event.competition} · {fixtureDisplay(event,clock.zone).compact} · {fixtureStatus(event,nowMs)}</Text>
                <Text style={styles.backBtnText}>Edit fixture →</Text>
              </TouchableOpacity>)}
            </>)}
            {tool?.permission==='manage_standings' && <>
              <Text style={styles.cardSub}>Choose a league and season to edit manual tables or review automatic totals and adjustments.</Text>
              {!managedLeagues.length && <Text style={styles.cardSub}>No active leagues in this scope.</Text>}
              {managedLeagues.map(league=><View key={league.id} style={styles.card}>
                <Text style={styles.cardTitle}>{league.name}</Text>
                <View style={styles.rolePickRow}>{STANDINGS_SEASONS.map(year=><TouchableOpacity key={year} style={styles.backBtn} accessibilityRole="button"
                  onPress={()=>{resetStandingDraft();setSelectedStandingsRegion(league.standings_group);setSelectedStandingsLeague(league.name);
                    setSelectedStandingsSeason(year);navigateToSection('standings');setToolId(tool.id);}}>
                  <Text style={styles.backBtnText}>Manage {year} →</Text></TouchableOpacity>)}</View>
              </View>)}
            </>}
          </View>}
          {/* SECTION 8: GLOBAL ADMIN (WITH AUDIT LOG & SUGGESTIONS) */}
          {activeSection === 'admin' && isGlobalAdmin && !isGuest && !selectedAdminUser && (
            <View>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{adminPage || 'Global Admin'}</Text>
              {adminPage && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>showAdminPage(null)}>
                <Text style={styles.backBtnText}>← Global Admin</Text>
              </TouchableOpacity>}
              {!adminPage && [
                ['Users','Find members and manage their roles',()=>showAdminPage('Users')],
                ['Permissions','Review and delegate permissions from a member’s account',()=>showAdminPage('Users')],
                ['Clubs','Open the directory and manage clubs',()=>navigateToSection('directory')],
                ['Fixtures and results','Open the Match Centre',()=>navigateToSection('hub')],
                ['League Management','Create leagues, manage records, timezones and standings',()=>showAdminPage('League Management')],

                ['Featured content','Manage editorial content',()=>navigateToSection('manage_featured')],
                ['Moderation',adminReports.length+' open reports',()=>showAdminPage('Moderation')],
                ['Suggestions',suggestionCount+' '+suggestionTab+' suggestions',()=>showAdminPage('Suggestions')],
                ['Audit log','Review administrative activity',()=>showAdminPage('Audit log')],


              ].map(([title,description,onPress])=><TouchableOpacity key={title} style={styles.card} accessibilityRole="button" onPress={onPress}>
                <Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardSub}>{description}</Text>
              </TouchableOpacity>)}

              {adminPage === 'Moderation' && <CaseReview reports={adminReports} refresh={fetchAdminReports} platform={hasGrant('moderate_content')}/>}
              {adminPage === 'Suggestions' && <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTag}>💡 USER SUGGESTIONS</Text>
                  <TouchableOpacity
                    disabled={suggestionLoading || !!dismissingSuggestion}
                    onPress={() => fetchAdminSuggestions(suggestionTab, 0)}
                  >
                    <Text style={styles.backBtnText}>↻ Refresh</Text>
                  </TouchableOpacity>
                </View>
                <View style={[styles.rolePickRow, { marginTop: 8, marginBottom: 8 }]}>
                  {['open', 'dismissed'].map((tab) => (
                    <TouchableOpacity
                      key={tab}
                      disabled={suggestionLoading || !!dismissingSuggestion}
                      style={[styles.chip, suggestionTab === tab && { borderColor: BRAND.solidOrange, backgroundColor: BRAND.solidOrange }]}
                      onPress={() => fetchAdminSuggestions(tab, 0)}
                    >
                      <Text style={[styles.chipText, suggestionTab === tab && { color: BRAND.onSolid }]}>
                        {tab === 'open' ? 'Open' : 'Dismissed'}
                        {suggestionTab === tab && !suggestionLoading && !suggestionLoadError ? ' (' + suggestionCount + ')' : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.cardSub}>
                  Dismissed suggestions are retained in Supabase and can be reviewed here.
                </Text>
                {suggestionLoading ? (
                  <ActivityIndicator color={BRAND.orange} style={{ marginVertical: 12 }} />
                ) : suggestionLoadError ? (
                  <Text style={[styles.cardSub, { marginTop: 8 }]}>{suggestionLoadError}</Text>
                ) : adminSuggestions.length === 0 ? (
                  <Text style={[styles.cardSub, { marginTop: 8 }]}>
                    {suggestionTab === 'open' ? 'No open suggestions.' : 'No dismissed suggestions.'}
                  </Text>
                ) : (
                  adminSuggestions.map((s) => (
                    <View key={s.id} style={styles.adminMemberBox}>
                      <Text style={styles.membershipClub}>{s.sender_name || 'Member'}</Text>
                      {s.created_at && <Text style={styles.cardSub}>Submitted {dateTimeLabel(s.created_at,clock.zone)}</Text>}
                      <Text style={[styles.postBody, { fontSize: 13, marginTop: 4 }]}>{s.message}</Text>
                      {s.status === 'open' ? (
                        <TouchableOpacity style={[styles.chip, { alignSelf: 'flex-start', marginTop: 8 }]}
                          disabled={!!dismissingSuggestion}
                          onPress={() => confirmDismissSuggestion(s)}>
                          <Text style={styles.chipText}>{dismissingSuggestion === s.id ? 'Dismissing...' : 'Dismiss'}</Text>
                        </TouchableOpacity>
                      ) : (
                        <Text style={[styles.cardSub, { marginTop: 8 }]}>
                          Dismissed{s.dismissed_at ? ' ' + dateTimeLabel(s.dismissed_at,clock.zone) : ''}
                          {s.dismissed_by ? ' by ' + getAuthorInfo(s.dismissed_by).name : ''}
                        </Text>
                      )}
                    </View>
                  ))
                )}
                {!suggestionLoading && !suggestionLoadError && (suggestionPage > 0 || suggestionCount > suggestionPageSize) && (
                  <View style={[styles.rowBetween, { marginTop: 12 }]}>
                    <TouchableOpacity style={styles.chip}
                      disabled={suggestionPage === 0 || !!dismissingSuggestion}
                      onPress={() => fetchAdminSuggestions(suggestionTab, suggestionPage - 1)}>
                      <Text style={styles.chipText}>Previous</Text>
                    </TouchableOpacity>
                    <Text style={styles.cardSub}>
                      Page {suggestionPage + 1} of {Math.max(1, Math.ceil(suggestionCount / suggestionPageSize))}
                    </Text>
                    <TouchableOpacity style={styles.chip}
                      disabled={(suggestionPage + 1) * suggestionPageSize >= suggestionCount || !!dismissingSuggestion}
                      onPress={() => fetchAdminSuggestions(suggestionTab, suggestionPage + 1)}>
                      <Text style={styles.chipText}>Next</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>}

              {adminPage === 'Audit log' && <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTag}>📋 RECENT ACTIVITY & AUDIT LOG</Text>
                  <TouchableOpacity onPress={fetchAdminAuditLogs}>
                    <Text style={styles.backBtnText}>↻ Refresh</Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.cardSub, { marginTop: 4, marginBottom: 8 }]}>
                  Full history also available in Supabase → Table Editor → audit_logs.
                </Text>
                {adminAuditLogs.length === 0 ? (
                  <Text style={styles.cardSub}>No activity logged yet.</Text>
                ) : (
                  adminAuditLogs.slice(0, 15).map((log) => (
                    <View key={log.id} style={styles.adminMemberBox}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.membershipClub}>{log.actor_name || 'Member'}</Text>
                        <Text style={styles.cardSub}>
                          {dateTimeLabel(log.created_at,clock.zone,true)}
                        </Text>
                      </View>
                      <Text style={[styles.cardTag, { marginTop: 2 }]}>
                        {log.action.replace(/_/g, ' ').toUpperCase()}
                      </Text>
                      {log.details ? (
                        <Text style={[styles.cardSub, { marginTop: 2 }]}>{log.details}</Text>
                      ) : null}
                    </View>
                  ))
                )}
              </View>}

              {adminPage === 'League Management' && <>
                <View style={styles.card}>
                  <TouchableOpacity style={styles.manageClubBtn} onPress={() => setCreatingLeague(!creatingLeague)} disabled={savingLeague}>
                    <Text style={styles.manageClubBtnText}>{creatingLeague ? 'Cancel league creation' : '+ Create League / Competition'}</Text>
                  </TouchableOpacity>
                  {creatingLeague && (
                    <>
                      <Text style={styles.label}>League / Competition name</Text>
                      <TextInput keyboardAppearance={mode} style={styles.input} value={leagueNameDraft} onChangeText={setLeagueNameDraft} maxLength={80}
                        placeholder="Enter league name" placeholderTextColor={BRAND.muted} />
                      <SearchPicker label="Standings / fixture category" selected={leagueGroupDraft}
                        options={LEAGUE_CATEGORY_FILTERS.filter(g => g !== 'All').map(g => ({id:g,label:g}))} onSelect={setLeagueGroupDraft} />
                      <SearchPicker label="Administrative region" selected={leagueRegionDraft}
                        options={[{id:'',label:'None / National'}, ...UK_REGIONS.map(g => ({id:g,label:g}))]} onSelect={setLeagueRegionDraft} />
                      <View style={styles.settingSwitchRow}>
                        <Text style={[styles.membershipClub,{flex:1}]}>Include in League Standings</Text>
                        <Switch value={leagueStandingsDraft} onValueChange={setLeagueStandingsDraft} trackColor={{false:BRAND.switchOff,true:BRAND.orange}} />
                      </View>
                      <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateLeague} disabled={savingLeague}>
                        <Text style={styles.primaryBtnText}>{savingLeague ? 'Saving...' : 'Create League'}</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>

              <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={()=>navigateToSection('standings')}>
                <Text style={styles.cardTitle}>Manage standings →</Text></TouchableOpacity>
              </>}
              {adminPage === 'League Management' && leagueCatalog.map(league=><View key={league.id} style={styles.card}>
                <Text style={styles.cardTitle}>{league.name}</Text>
                <Text style={styles.cardSub}>{[league.region,league.standings_group,league.fixture_timezone].filter(Boolean).join(' · ')}</Text>
                <Text style={styles.cardSub}>{league.archived_at?'Archived':'Active'}</Text>
                <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
                  onPress={()=>changeLeagueStatus(league,league.archived_at?'restore':'archive')}>
                  <Text style={styles.backBtnText}>{league.archived_at?'Restore league':'Archive league'}</Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>changeLeagueStatus(league,'remove')}>
                  <Text style={styles.backBtnText}>Delete unused league</Text>
                </TouchableOpacity>
              </View>)}
              {adminPage === 'League Management' && <View style={styles.card}>
                <Text style={styles.cardTitle}>Fixture timezone defaults</Text>
                <SearchPicker label="Competition" selected={timezoneTarget} onSelect={setTimezoneTarget}
                  options={leagueCatalog.map(l=>({id:l.id,label:l.name}))}/>
                {timezoneTarget&&<SearchPicker maxOptions={35} label="Competition timezone"
                  selected={leagueCatalog.find(l=>l.id===timezoneTarget)?.fixture_timezone||''}
                  options={[{id:'',label:'Use host track timezone'},...zoneOptions([leagueCatalog.find(l=>l.id===timezoneTarget)?.fixture_timezone])]}
                  onSelect={zone=>saveTimezone('leagues',timezoneTarget,zone)}/>}
              </View>}

              {adminPage === 'Users' && <>
              <PrivateLookup refresh={fetchPublicData}/>
              <TextInput keyboardAppearance={mode}
                style={[styles.input, { marginBottom: 14 }]}
                placeholder="Search adult members by name..."
                placeholderTextColor={BRAND.muted}
                value={adminSearch}
                onChangeText={setAdminSearch}
              />
              {allProfiles
                .filter((p) => {
                  const q = adminSearch.toLowerCase();
                  return (
                    (p.full_name || '').toLowerCase().includes(q) ||
                    (p.email || '').toLowerCase().includes(q)
                  );
                })
                .map((prof) => (
                  <TouchableOpacity
                    key={prof.id}
                    style={styles.card}
                    onPress={() => {
                      setCorrectedName(''); setNameCorrectionReason('');
                      adminListOffset.current=adminScrollOffset.current;
                      setSelectedAdminUser(prof);
                      mainScroll.current?.scrollTo({y:0,animated:false});
                      setGrantValue('');
                      fetchAdminGrants();
                    }}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>{prof.full_name || 'Unnamed User'}</Text>
                      <Text style={styles.backBtnText}>Edit Roles →</Text>
                    </View>
                    {prof.email ? <Text style={styles.cardSub}>{prof.email}</Text> : null}
                  </TouchableOpacity>
                ))}
              </>}
            </View>
          )}

          {activeSection === 'admin' && isGlobalAdmin && !isGuest && selectedAdminUser && (
            <View>
              <TouchableOpacity style={styles.backBtn} onPress={returnToAdminUsers}>
                <Text style={styles.backBtnText}>← Back to All Users</Text>
              </TouchableOpacity>
              <Text style={styles.sectionTitle} accessibilityRole="header">{selectedAdminUser.full_name}</Text>
              <AccountReview key={selectedAdminUser.id} target={selectedAdminUser.id} refresh={fetchPublicData}/>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Correct display name</Text>
                <TextInput accessibilityLabel="Corrected display name" placeholder="Corrected display name"
                  placeholderTextColor={BRAND.muted} style={styles.input} value={correctedName}
                  maxLength={100} onChangeText={setCorrectedName}/>
                <TextInput accessibilityLabel="Reason for correction" placeholder="Reason for correction"
                  placeholderTextColor={BRAND.muted} style={styles.input} value={nameCorrectionReason}
                  maxLength={300} onChangeText={setNameCorrectionReason}/>
                <TouchableOpacity style={styles.backBtn} disabled={!correctedName.trim()||nameCorrectionReason.trim().length<3}
                  onPress={()=>Alert.alert('Correct display name?', 'The correction and reason are recorded in the audit log.',[
                    {text:'Cancel',style:'cancel'},{text:'Save correction',onPress:correctDisplayName},
                  ])}><Text style={styles.backBtnText}>Save correction</Text></TouchableOpacity>
              </View>


              <View style={styles.card}>
                <Text style={styles.cardTag}>GLOBAL ACCOUNT ROLES (NO CLUB NEEDED)</Text>
                <View style={styles.rolePickRow}>
                  {GLOBAL_ASSIGNABLE_ROLES.filter(r=>r!=='regional_admin').map((roleOpt) => {
                    const active = (selectedAdminUser.base_roles || []).includes(roleOpt);
                    return (
                      <TouchableOpacity
                        key={roleOpt}
                        style={[styles.chip, active && styles.chipSelected, { marginBottom: 4 }]}
                        onPress={() => adminToggleGlobalBaseRole(selectedAdminUser, roleOpt)}
                      >
                        <Text style={styles.chipText}>
                          {active
                            ? `✓ ${roleOpt.replace('_', ' ').toUpperCase()}`
                            : `+ ${roleOpt.replace('_', ' ').toUpperCase()}`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTag}>LOCAL ADMIN PERMISSIONS</Text>
                <Text style={styles.cardSub}>Membership grants cover requests and basic role tags. Club secretaries and Global Admins retain manager assignments and member removals.</Text>
                {adminGrants.filter(g=>g.user_id===selectedAdminUser.id&&!g.revoked_at).map(g=>(
                  <View key={g.id} style={styles.adminMemberBox}>
                    <Text style={styles.membershipClub}>{GRANT_OPTIONS.find(p=>p.id===g.permission)?.label||g.permission}</Text>
                    <Text style={styles.cardSub}>{grantScopeLabel(g)}</Text>
                    <TouchableOpacity style={styles.manageClubBtn} disabled={savingGrant} onPress={()=>revokeAdminGrant(g)}><Text style={[styles.manageClubBtnText,{color:BRAND.red}]}>Revoke</Text></TouchableOpacity>
                  </View>
                ))}
                <GrantHistory key={selectedAdminUser.id} userId={selectedAdminUser.id} activeGrants={adminGrants} zone={clock.zone}
                  describe={grant=>(GRANT_OPTIONS.find(p=>p.id===grant.permission)?.label||grant.permission)+' · '+grantScopeLabel(grant)}/>
                <SearchPicker label="Permission" selected={grantPermission} options={GRANT_OPTIONS} onSelect={id=>{setGrantPermission(id);setGrantScope(GRANT_OPTIONS.find(p=>p.id===id)?.scopes[0]||'global');setGrantValue('');}} />
                <SearchPicker label="Scope" selected={grantScope} options={(GRANT_OPTIONS.find(p=>p.id===grantPermission)?.scopes||[]).map(s=>({id:s,label:s==='global'?'All scopes':s}))} onSelect={s=>{setGrantScope(s);setGrantValue('');}} />
                {grantScope!=='global'&&<SearchPicker label={grantScope} selected={grantValue}
                    options={grantScope==='club'?clubs.map(c=>({id:c.id,label:c.name}))
                      :grantScope==='league'?leagueCatalog.map(l=>({id:l.id,label:l.name}))
                      :UK_REGIONS.map(r=>({id:r,label:r}))} onSelect={setGrantValue}/>}
                <TouchableOpacity style={styles.primaryBtn} disabled={savingGrant} onPress={saveAdminGrant}><Text style={styles.primaryBtnText}>{savingGrant?'Saving...':'Grant Permission'}</Text></TouchableOpacity>
              </View>
              <View style={styles.card}>
                <Text style={styles.cardTag}>CLUB ASSIGNMENTS</Text>
                {allUserRoles
                  .filter((ur) => ur.user_id === selectedAdminUser.id)
                  .map((ur) => {
                    const clubObj = clubs.find((c) => c.id === ur.club_id);
                    return (
                      <View key={ur.id} style={styles.adminMemberBox}>
                        <Text style={styles.membershipClub}>{clubObj?.name || 'Club'}</Text>
                        <View style={[styles.rolePickRow, { marginTop: 8 }]}>
                          {ALL_ASSIGNABLE_ROLES.filter(r=>r!=='regional_admin').map((roleOpt) => {
                            const active = (ur.roles || []).includes(roleOpt);
                            return (
                              <TouchableOpacity
                                key={roleOpt}
                                style={[styles.chip, active && styles.chipSelected, { marginBottom: 4 }]}
                                onPress={() =>
                                  adminToggleUserClubRole(selectedAdminUser.id, ur.club_id, roleOpt)
                                }
                              >
                                <Text style={styles.chipText}>
                                  {active
                                    ? `✓ ${roleOpt.replace('_', ' ').toUpperCase()}`
                                    : `+ ${roleOpt.replace('_', ' ').toUpperCase()}`}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTag}>ASSIGN NEW CLUB</Text>
                <SearchPicker label="Club" options={clubs.map(c => ({id:c.id,label:c.name}))} selected={adminAssignClubId} onSelect={setAdminAssignClubId} />

                <View style={[styles.rolePickRow, { marginTop: 8 }]}>
                  {ALL_ASSIGNABLE_ROLES.filter(r=>r!=='regional_admin').map((roleOpt) => (
                    <TouchableOpacity
                      key={roleOpt}
                      style={[styles.chip, { marginBottom: 6 }]}
                      onPress={() =>
                        adminAssignClubId &&
                        adminToggleUserClubRole(selectedAdminUser.id, adminAssignClubId, roleOpt)
                      }
                    >
                      <Text style={styles.chipText}>+ {roleOpt.replace('_', ' ').toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          )}
          </>}
        </ScrollView>
        </Animated.View>
        </BlurTargetView>
      </KeyboardAvoidingView>
      {!keyboardVisible&&<BottomDock active={dockSection} clubRequestsPending={pendingJoinRequests.length > 0} navigate={navigateToSection} reduceMotion={reduceMotion} glassEnabled={glassEnabled&&!reduceTransparency} blurTarget={blurTarget} hapticsEnabled={hapticsEnabled} bottomInset={insets.bottom} onHeight={setDockHeight} />}

      {/* SLIDE-OUT SIDEBAR */}
      <Modal visible={drawerOpen} transparent animationType={reduceMotion?'none':'fade'} onRequestClose={() => closeDrawer()}>
        <View style={styles.modalRoot}>
          <TouchableOpacity accessible={false} importantForAccessibility="no" style={styles.modalBackdrop} activeOpacity={1} onPress={() => closeDrawer()} />
          <Animated.View accessibilityViewIsModal onAccessibilityEscape={()=>closeDrawer()}
            style={[
              styles.drawerContainer,
              {
                width: DRAWER_WIDTH,
                paddingTop: Math.max(insets.top, 12),
                paddingBottom: Math.max(insets.bottom, 12),
                transform: [{ translateX: slideAnim }],
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.drawerHeader}>
                <View style={styles.headerBrand}>
                  <Text style={styles.headerLogo}>SevenThree</Text>
                  <Text style={styles.headerHub}> HUB</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close navigation menu" onPress={() => closeDrawer()} style={styles.closeDrawerBtn}>
                  <Text style={styles.closeDrawerText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerUserBox}>
                <Text style={styles.drawerUserName}>
                  {isGuest ? 'Guest Browsing' : userProfile?.full_name || 'Member'}
                </Text>
                <View style={[styles.badgeContainer, { marginTop: 6 }]}>
                  {visibleGlobalRoles.map((role) => (
                    <View key={role} style={styles.roleBadge}>
                      <Text style={styles.roleBadgeText}>{role.replace('_', ' ').toUpperCase()}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <ScrollView style={{ flex: 1, paddingHorizontal: 12, paddingTop: 10 }}>
                {drawerMenuItems.map((item) => {
                  const active = activeSection === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.drawerItem, active && styles.drawerItemActive]}
                      accessibilityRole="button" accessibilityState={{selected:active}} onPress={() => navigateFromDrawer(item.key)}
                    >
                      <View style={{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',gap:12}}>
                        <HubIcon name={item.icon} color={active?BRAND.accent:BRAND.muted} />
                        <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>
                          {item.label}
                        </Text>
                      </View>
                      {typeof item.count === 'number' && item.count > 0 && (
                        <View style={styles.drawerCountPill}>
                          <Text style={styles.drawerCountText}>{item.count}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.drawerFooter}>
                <TouchableOpacity accessibilityRole="button" style={styles.drawerSignOutBtn} onPress={() => closeDrawer(handleSignOut)}>
                  <Text style={styles.drawerSignOutText}>
                    {isGuest ? 'Sign In / Create Account' : 'Sign Out'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

export default function App({ sharedContent }) {
  return (
    <SafeAreaProvider>
      <ThemeProvider><Gate>{access=><MainApp access={access} sharedContent={sharedContent}/>}</Gate></ThemeProvider>
    </SafeAreaProvider>
  );
}
