import React from 'react';
import {Pagination} from 'antd';

export default function ListPagination({total, pageSize, className, ...props}) {
 return total > pageSize ? <Pagination {...props} className={['tc-list-pagination',className].filter(Boolean).join(' ')} total={total} pageSize={pageSize}/> : null;
}
