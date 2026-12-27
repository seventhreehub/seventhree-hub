import TouchableOpacity from './Action';
import React, { useState } from 'react';
import { Platform, Text,  View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { dateLabel, dateTimeLabel } from './displayDates.mjs';

export default function CalendarField({label, value, onChange, styles, allowClear=true}) {
  const [open,setOpen]=useState(false);
  const selected=value ? new Date(value+'T12:00:00') : new Date();
  return <View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} style={styles.backBtn} onPress={()=>setOpen(!open)}>
      <Text style={styles.backBtnText}>{label} · {dateLabel(value)||'Choose date'}</Text>
    </TouchableOpacity>
    {open && <DateTimePicker mode="date" value={selected} display={Platform.OS==='ios'?'inline':'default'}
      onChange={(_event,next)=>{
        if (Platform.OS!=='ios') setOpen(false);
        if (next) onChange([next.getFullYear(),next.getMonth()+1,next.getDate()].map(part=>String(part).padStart(2,'0')).join('-'));
      }}/>}
    {open && Platform.OS==='ios' && <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
      onPress={()=>setOpen(false)}><Text style={styles.backBtnText}>Done</Text></TouchableOpacity>}
    {allowClear && !!value && <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Clear '+label}
      style={styles.backBtn} onPress={()=>onChange('')}><Text style={styles.backBtnText}>Clear date</Text></TouchableOpacity>}
  </View>;
}

export function CalendarTimeField({label,value,onChange,styles,allowClear=true}) {
  const [showTime,setShowTime]=useState(false);
  const parsed=value ? new Date(value) : null;
  const selected=parsed && Number.isFinite(+parsed) ? parsed : null;
  const day=selected ? [selected.getFullYear(),selected.getMonth()+1,selected.getDate()]
    .map(part=>String(part).padStart(2,'0')).join('-') : '';
  return <View>
    <CalendarField label={label+' date'} value={day} styles={styles} allowClear={allowClear}
      onChange={next=>{
        if (!next) { setShowTime(false); onChange(''); return; }
        const date=selected ? new Date(selected) : new Date();
        const [year,month,dayOfMonth]=next.split('-').map(Number);
        date.setFullYear(year,month-1,dayOfMonth);
        if (!selected) date.setHours(12,0,0,0);
        onChange(date.toISOString());
      }}/>
    {!!selected && <TouchableOpacity accessibilityRole="button" accessibilityLabel={label+' time'}
      style={styles.backBtn} onPress={()=>setShowTime(!showTime)}>
      <Text style={styles.backBtnText}>{label} · {dateTimeLabel(selected,undefined,true)}</Text>
    </TouchableOpacity>}
    {!!selected && showTime && <DateTimePicker mode="time" value={selected} is24Hour
      onChange={(_event,next)=>{
        if (Platform.OS!=='ios') setShowTime(false);
        if (next) {
          selected.setHours(next.getHours(),next.getMinutes(),0,0);
          onChange(selected.toISOString());
        }
      }}/>}
    {!!selected && showTime && Platform.OS==='ios' && <TouchableOpacity accessibilityRole="button"
      style={styles.backBtn} onPress={()=>setShowTime(false)}><Text style={styles.backBtnText}>Done</Text></TouchableOpacity>}
  </View>;
}
