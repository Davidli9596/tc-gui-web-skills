import React from 'react';
import {DatePicker} from 'antd';
import dayjs from 'dayjs';

const dateFormat='YYYY-MM-DD';

export default function DateField({value,onChange,...props}){
 return <DatePicker {...props} style={{width:'100%'}} format={dateFormat}
   value={value?dayjs(value):null} onChange={date=>onChange?.(date?.format(dateFormat))}/>;
}
