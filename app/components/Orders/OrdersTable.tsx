// OrdersTable.tsx
import { Table } from '../Ui/Table';
import { OrderRow } from './OrderRow';
import React from 'react';

const orderColumns: Column[] = [
  { key: 'id', label: 'Order ID', align: 'left' as 'left' },
  { key: 'customer', label: 'Customer', align: 'left' as 'left' },
  { key: 'status', label: 'Status', align: 'center' as 'center' },
  { key: 'total', label: 'Total', align: 'right' as 'right' },
  { key: 'actions', label: 'Actions', align: 'center' as 'center' },
];

const orderRows = [
  { id: '#1023', customer: 'Acme Ltd', status: 'Pending', total: '$500' },
  { id: '#1024', customer: 'Beta Co', status: 'Approved', total: '$750' },
];

export function OrdersTable() {
  return (
    <Table
      title="Orders"
      columns={orderColumns}
      rows={orderRows}
      renderRow={(row: { id: string; customer: string; status: string; total: string }) => (
        <OrderRow
          key={row.id} // ✅ unique key for each row
          id={row.id}
          customer={row.customer}
          status={row.status}
          total={row.total}
        />
      )}
      footer={<span className="cursor-pointer hover:text-[#fabb20]">Manage Orders → View All</span>}
    />
  );
}

type Column = {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
};
