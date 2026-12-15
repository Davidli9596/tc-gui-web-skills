import React from 'react';
import {Pagination} from 'antd';

export default function ListPagination({total, pageSize, ...props}) {
 return total > pageSize ? <Pagination {...props} total={total} pageSize={pageSize}/> : null;
}
