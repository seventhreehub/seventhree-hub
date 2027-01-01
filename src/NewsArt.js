import React from 'react';
import {View} from 'react-native';
import Svg,{Path,Circle,G,Rect,Ellipse} from 'react-native-svg';

// Original screen-printed race graphics. All lettering lives in native Text.
const ink='#091529', paper='#fff4dc';
const palettes={
  Events:['#ff572b','#ffac48','#ffe1a0'],
  General:['#3263e2','#60b3ff','#bdeeff'],
  Rules:['#068076','#3fd2ae','#b8ffda'],
  Cancellations:['#d22542','#ff655a','#ffd1a9'],
};
const spokes=Array.from({length:12},(_,i)=>{
  const a=i*Math.PI/12,x=(Math.cos(a)*38).toFixed(1),y=(Math.sin(a)*38).toFixed(1);
  return 'M'+(-x)+' '+(-y)+' L'+x+' '+y;
}).join(' ');
function Wheel({x}){
  return <G transform={'translate('+x+' 126)'}>
    <Circle r={42} fill="none" stroke={ink} strokeWidth={8}/>
    <Circle r={38} stroke={paper} strokeWidth={1.3} fill="none"/>
    <Path d={spokes} stroke={ink} strokeOpacity={0.76} strokeWidth={0.9}/>
    <Circle r={4} fill={ink}/>
    <Path d="M-42 0A42 42 0 0 1 -14 -40" stroke={paper} strokeWidth={1} fill="none"/>
  </G>;
}
function Racer({accent}){
  return <G>
    <Wheel x={123}/><Wheel x={259}/>
    <Path d="M123 126L160 73 231 78 180 130Z M180 130L151 57M180 130L233 88M259 126L225 66 216 45 236 45" stroke={ink} strokeWidth={6} fill="none" strokeLinejoin="round"/>
    <Path d="M124 124L160 73 231 78 M180 130L233 88M259 126L229 71" stroke={paper} strokeWidth={2.5} fill="none"/>
    <Path d="M132 56Q135 52 166 55L169 58 145 61Z" fill={ink}/>
    <Path d="M161 142L198 112" stroke={ink} strokeWidth={5}/>
    <Circle cx={180} cy={130} r={11} fill={ink} stroke={paper} strokeWidth={1.3}/>
    <Path d="M157 58L197 58Q210 59 212 70L199 105 218 111 216 115 189 113 188 102 193 77 155 80Z" fill={ink}/>
    <Path d="M199 78L191 101 195 82M194 106L211 112 192 110Z" fill={accent}/>
    <Path d="M147 50Q153 31 188 20L210 20 218 36 190 51 172 68 144 63Z" fill={paper}/>
    <Path d="M147 49L158 35 194 20 204 23 169 43 158 54ZM163 57L196 38 174 61Z" fill={accent}/>
    <Path d="M144 51L175 57 186 81Q189 88 181 97L158 126 159 135 172 143 170 147 143 142 143 131 166 90 143 70Q133 60 144 51Z" fill={ink}/>
    <Path d="M147 53L152 54 174 86 169 83ZM175 94L151 128 161 106ZM146 136L165 144 148 141Z" fill={paper}/>
    <Path d="M202 29L210 11 238 15 246 29 241 31 238 40 225 35 220 26 214 37Z" fill={ink}/>
    <Path d="M205 22Q209 3 229 6Q245 7 249 21L232 21 217 28Z" fill={paper}/>
    <Path d="M211 18Q222 6 238 12L222 14ZM219 21L242 15 229 20Z" fill={ink}/>
    <Path d="M230 23L246 22 242 27 233 27Z" fill={accent}/>
    <Path d="M195 29Q203 19 215 28L220 47 237 43 245 48 240 55 214 61Q207 62 204 53Z" fill={ink}/>
    <Path d="M192 31Q201 16 212 27L217 39 201 45Z" fill={paper}/>
    <Path d="M196 34L214 30 215 34 198 39Z" fill={accent}/>
    <Path d="M209 49L214 56 232 52 215 53Z" fill={paper}/>
  </G>;
}
function Lights({x,y}){
  return <G transform={'translate('+x+' '+y+')'}>
    <Path d="M-2 8H2L4 98H-4Z M-23 -12H23V12H-23Z" fill={ink}/>
    {[-15,-5,5,15].map(dx=><G key={dx}>
      <Circle cx={dx} cy={-5} r={3.5} fill={paper}/>
      <Circle cx={dx} cy={5} r={3.5} fill={paper}/>
    </G>)}
  </G>;
}
function Track(){
  return <G>
    <Rect width={360} height={152} fill="#162c6e"/>
    <Circle cx={212} cy={80} r={68} fill="#3751ae"/>
    <Circle cx={212} cy={80} r={51} fill="#ff8d77"/>
    <Path d="M0 63H360V95H0ZM0 48L140 55H0ZM360 35L227 48H360Z" fill="#796ab9"/>
    <Path d="M0 75L60 60 104 72 146 66 193 78 222 62 281 79 360 54V100H0Z" fill="#393e86"/>
    <Path d="M0 42L118 83H206L73 42ZM290 34L136 94H224L355 34Z" fill="#b9eaff" opacity={0.33}/>
    <Path d="M0 82L107 29 189 85 252 29 360 86Z" fill="#cce8ff" opacity={0.24}/>
    <Lights x={52} y={34}/><Lights x={112} y={28}/><Lights x={252} y={28}/><Lights x={322} y={28}/>
    <Path d="M0 60L90 86H270L360 61V152H0Z" fill={ink}/>
    <Path d="M0 76L90 91H264L360 75V83L264 95H91L0 82Z" fill="#769dff"/>
    <Path d="M0 72L90 89H269L360 70" stroke={paper} fill="none" strokeWidth={2}/>
    <Ellipse cx={180} cy={128} rx={206} ry={32} fill="#486bf1"/>
    <Ellipse cx={180} cy={128} rx={177} ry={27} fill="none" stroke="#9acaff" strokeWidth={1.5}/>
    <Ellipse cx={180} cy={128} rx={146} ry={21} fill="#172e57" stroke={paper} strokeWidth={3}/>
    <Path d="M71 130Q143 108 293 124Q238 124 181 141Z" fill="#1c506b"/>
    <Path d="M128 98L135 108M134 98L141 108" stroke={paper} strokeWidth={3}/>
  </G>;
}
function Flag(){
  return <G transform="translate(124 14) scale(0.85) rotate(10 51 82)">
    <Path fill={ink} d="M9 8H17V169H9Z M17 14C62 -16 78 38 140 8V93C85 126 57 67 17 100Z"/>
    <Path fill={paper} d="M22 19C63 -4 78 44 134 18V89C88 113 60 60 22 89Z"/>
    <Path d="M59 31L98 78M98 39L59 71" stroke="#c31a36" strokeWidth={11}/>
  </G>;
}
function Rules(){
  return <G transform="translate(116 21) scale(0.89) rotate(-10 72 64)">
    <Path d="M0 13Q39 0 73 24Q111 1 151 14V121Q103 105 73 132Q42 107 0 120Z" fill={ink}/>
    <Path d="M8 6Q37 0 70 20V117Q45 98 8 103ZM77 20Q108 0 143 6V103Q104 99 77 117Z" fill={paper}/>
    <Path d="M21 29L55 37M21 43L55 51M21 57L55 65M21 71L45 77M93 83L131 74" stroke={ink} strokeWidth={5}/>
    <Path d="M93 47L105 57 130 26" stroke="#008471" strokeWidth={9} fill="none"/>
    <Path d="M111 89L125 86V129L118 122 111 132Z" fill="#ff5126"/>
  </G>;
}
export const NewsArt=React.memo(function NewsArt({category,small=false}){
  const [base,mid,light]=palettes[category]||palettes.General;
  const flag=category==='Cancellations', rules=category==='Rules';
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none"
    style={{width:small?84:'100%',height:small?82:undefined,aspectRatio:small?undefined:360/152,overflow:'hidden',borderRadius:small?12:0,backgroundColor:base}}>
    <Svg width="100%" height="100%" viewBox={small?'94 0 186 152':'0 0 360 152'} preserveAspectRatio="xMidYMid slice">
      {!flag&&!rules&&category!=='Events'?<Track/>:<G>
      <Rect width={360} height={152} fill={base}/>
      <Path d="M0 0H186L0 97Z M360 15V92L0 150V138Z" fill={mid}/>
      <Circle cx={211} cy={83} r={75} fill={light}/>
      <Path d="M0 96L173 57 0 108ZM0 117L160 89 0 124ZM0 72L127 48 0 79ZM272 77L360 42V51Z" fill={paper}/>
      <Path d="M0 142L360 92V159H0Z" fill={mid}/>
      <Path d="M0 149L360 105V111ZM0 137L93 128 0 143ZM280 87L360 68V75Z" fill={ink}/>
      <Path d="M0 0H87L0 44ZM0 52L100 0H121L0 60ZM286 152L360 122V152Z" fill={ink}/>
      <Path d="M308 152L360 133V136Z" fill={paper}/>
      {flag?<Flag/>:rules?<Rules/>:<Racer accent={base}/>}
      </G>}
    </Svg>
  </View>;
});
