import React from 'react';
import { Image, Text, View } from 'react-native';
import { graphicRows } from './report.mjs';

export default function PublicityCard({report,rows,current=0,pageCount=1,graphicWidth,captureRef}) {
  const font=graphicWidth/350;
  return (
    <View ref={captureRef} collapsable={false} accessible accessibilityLabel={report.title+' graphic preview'}
          style={{width:graphicWidth,aspectRatio:0.8,alignSelf:'center',
            backgroundColor:'#13171d',padding:18*font,borderTopWidth:8*font,borderTopColor:'#ff6b24'}}>
          <View style={{marginBottom:14*font}}>
            <Text style={{color:'#ff8e55',fontSize:15*font,fontWeight:'900'}}>SevenThree Hub</Text>
            <Text numberOfLines={2} style={{color:'#fff',fontSize:25*font,fontWeight:'900',marginVertical:5*font}}>{report.title}</Text>
            <Text numberOfLines={2} style={{color:'#d1d7e0',fontSize:13*font}}>{report.subtitle}</Text>
          </View>
          <View style={{flex:1,gap:Math.min(10,25/rows.length)*font}}>
            {graphicRows(report,rows).map((row,index)=><View key={index} style={{flex:1,flexDirection:'row',
              alignItems:'center',paddingHorizontal:10*font,borderRadius:8*font,backgroundColor:index%2===0?'#252b34':'#20262e'}}>
              {!!row.score && (row.logo ?
                <Image source={{uri:row.logo}} resizeMode="contain" style={{width:(rows.length<=3?48:28)*font,height:(rows.length<=3?48:28)*font,marginRight:8*font}}/> :
                <Text style={{width:(rows.length<=3?48:28)*font,color:'#ff8e55',fontWeight:'900',textAlign:'center',marginRight:8*font,
                  fontSize:(rows.length<=3?19:11)*font}}>{row.label.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()}</Text>)}
              <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={{flex:1,color:'#fff',fontWeight:'800',
                fontSize:(rows.length<=3?24:rows.length<=5?17:13)*font}}>{row.label}</Text>
              {!!row.score && <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{textAlign:'right',minWidth:44*font,
                maxWidth:104*font,marginLeft:6*font,color:'#ff8e55',fontWeight:'900',
                fontVariant:['tabular-nums'],fontSize:(rows.length<=3?49:rows.length<=5?31:20)*font}}>{row.score}</Text>}
            </View>)}
          </View>
          <Text numberOfLines={1} style={{color:'#d1d7e0',fontWeight:'800',fontSize:12*font,marginTop:10*font}}>
            {[report.footer,pageCount>1?'Page '+(current+1)+' of '+pageCount:null].filter(Boolean).join(' · ')}
          </Text>
        </View>
  );
}
