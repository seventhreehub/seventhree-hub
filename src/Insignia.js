import React from 'react';
import {View,Text,useWindowDimensions} from 'react-native';
import Svg,{Circle,Path,G} from 'react-native-svg';
import {LinearGradient} from 'expo-linear-gradient';

const cream='#fff3d7',ink='#101932';
const palette={
  trophy:['#ffb633','#ff743c'],market:['#65dfc9','#2381bd'],clubs:['#5ce1ed','#2370db'],
  chat:['#ff926b','#fc5345'],flag:['#ff9664','#f04420'],photo:['#ffb1c6','#a165df'],
  settings:['#becfea','#627cba'],stats:['#ab99ff','#565ee4'],book:['#6ce1ba','#1a9f9b'],
};
const artwork={
  trophy:<>
    <Path d="M36 27H14Q16 55 42 56M63 27H85Q84 55 57 56" fill="none" stroke={cream} strokeWidth={6}/>
    <Path d="M25 17H74L70 43Q68 58 54 62L56 74H68L73 84H26L31 74H44L46 62Q32 58 30 43Z" fill="#ffb633"/>
    <Path d="M25 17H50L43 54 34 46Z M22 16H77V22H22ZM31 74H67V77H31Z" fill={cream}/>
    <Path d="M50 28L54 36 64 37 57 44 59 53 50 48 41 53 43 44 36 37 46 36Z" fill={ink}/>
  </>,
  market:<>
    <Circle cx={50} cy={50} r={38} fill={ink} stroke={cream} strokeWidth={5}/>
    {Array.from({length:10},(_,i)=><Path key={i} d="M50 16V84" stroke="#68dbc9" strokeWidth={1.4} transform={'rotate('+i*18+' 50 50)'}/>)}
    <Circle cx={50} cy={50} r={10} fill={cream}/><Circle cx={50} cy={50} r={5} fill={ink}/>
    <Path d="M20 53A30 30 0 0 1 55 20" stroke={cream} strokeWidth={3} fill="none"/>
  </>,
  clubs:<>
    <Path d="M37 12L15 21 3 43 21 53 27 44 25 87H76L73 44 80 53 98 43 85 21 63 12Q50 27 37 12Z" fill={cream}/>
    <Path d="M37 12Q50 29 63 12L69 15Q52 43 31 15ZM27 44L74 60V70L26 54ZM26 60L75 77V82L26 66ZM15 21L25 28 17 50 3 43ZM85 21L75 28 83 50 98 43Z" fill="#2465cb"/>
    <Path d="M56 34H67V43L61 48 56 43Z" fill={ink}/>
  </>,
  chat:<>
    <Path d="M40 39H90V75H80V88L63 75H40Z" fill="#ff8f61"/>
    <Path d="M10 16H76V60H42L22 75V60H10Z" fill={cream}/>
    {[26,43,60].map(x=><Circle key={x} cx={x} cy={38} r={4.5} fill={ink}/>)}
  </>,
  flag:<>
    <Path d="M22 13V92" stroke={cream} strokeWidth={5}/>
    <Path d="M24 15H88V63H24Z" fill={cream}/>
    <Path d="M24 15H40V31H24ZM56 15H72V31H56ZM40 31H56V47H40ZM72 31H88V47H72ZM24 47H40V63H24ZM56 47H72V63H56Z" fill={ink}/>
  </>,
  stats:<>
    <Path d="M15 56H32V83H15ZM42 44H59V83H42ZM69 29H86V83H69Z" fill={cream}/>
    <Path d="M12 44L36 27 51 31 85 8" stroke="#ff996c" strokeWidth={6} fill="none"/>
  </>,
  photo:<>
    <Path d="M8 23H28L36 13H61L70 23H92V79H8Z" fill={cream}/>
    <Circle cx={50} cy={51} r={24} fill={ink}/><Circle cx={50} cy={51} r={15} fill="#ca7efa"/>
    <Circle cx={44} cy={45} r={6} fill={cream}/><Path d="M74 30H85V36H74Z" fill={ink}/>
  </>,
  settings:<>
    {[26,50,74].map((y,i)=><G key={y}><Path d={'M12 '+y+'H88'} stroke={cream} strokeWidth={6}/>
      <Circle cx={[31,68,45][i]} cy={y} r={10} fill={ink} stroke="#b9cdfb" strokeWidth={5}/></G>)}
  </>,
  book:<>
    <Path d="M16 11H78L87 22V88H16Z" fill={cream}/>
    <Path d="M24 11V88M37 34H73M37 48H73M37 62H61" stroke={ink} strokeWidth={5}/>
    <Path d="M61 11V31L69 25 77 31V11Z" fill="#ff7145"/>
  </>,
};
export const Insignia=React.memo(function Insignia({kind,size=84}){
  const [a,b]=palette[kind]||palette.flag;
  return <View accessible={false} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={size} height={size} viewBox="0 0 112 112">
      <Circle cx={56} cy={56} r={49} fill={b}/>
      <Path d="M10 36L85 16 96 25 5 57ZM13 84L104 52 100 74 28 97Z" fill={a}/>
      <G transform="translate(12 12) rotate(-9 44 44) scale(0.88)">{artwork[kind]||artwork.flag}</G>
    </Svg>
  </View>;
});
const kinds={'Fixtures & results':'flag','League tables':'trophy','Club Hub':'clubs',Explore:'clubs',
  'Buy & sell':'market',Community:'chat',Account:'settings','Stories & creators':'photo',
  'My season':'stats',Personal:'stats',Championship:'trophy',Progression:'trophy',Regulations:'book',Administration:'settings',Trackside:'flag'};
export function SectionCover({children,kicker}){
  const {width,fontScale}=useWindowDimensions();
  const kind=kinds[kicker]||'flag';
  const compact=width/fontScale<355;
  const [a,b]=palette[kind];
  return <View style={{flexGrow:1,flexShrink:1,marginBottom:14}}>
    <LinearGradient colors={['#101b30','#17233d',b+'99']} start={{x:0,y:0}} end={{x:1,y:0.85}}
      style={{borderRadius:17,overflow:'hidden',paddingLeft:16,paddingRight:9,paddingVertical:12,flexDirection:'row',gap:6,alignItems:'center',minHeight:98,backgroundColor:ink}}>
      <View style={{flex:1,gap:6}}>
        <Text style={{fontSize:10.5,letterSpacing:1.45,fontWeight:'900',textTransform:'uppercase',color:a}}>{kicker}</Text>
        <Text accessibilityRole="header" style={{fontSize:compact?23:27,color:'#fff',letterSpacing:-0.8,fontWeight:'900'}}>{children}</Text>
      </View>
      {width/fontScale>=285&&<Insignia kind={kind} size={compact?54:76}/>}
    </LinearGradient>
  </View>;
}
