import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

interface TableBorderDemoProps {
  className?: string;
}

export function TableBorderDemo({ className }: TableBorderDemoProps) {
  const sampleData = [
    { id: '01', status: 'Pending', amount: '$20,000.00', statusColor: 'orange' },
    { id: '02', status: 'Rejected', amount: '$20,000.00', statusColor: 'red' },
    { id: '03', status: 'Completed', amount: '$20,000.00', statusColor: 'green' },
    { id: '04', status: 'Completed', amount: '$20,000.00', statusColor: 'green' },
    { id: '05', status: 'Completed', amount: '$20,000.00', statusColor: 'green' },
  ];

  const getStatusVariant = (statusColor: string) => {
    switch (statusColor) {
      case 'orange':
        return 'bg-orange-50 text-orange-600 border-orange-200';
      case 'red':
        return 'bg-red-50 text-red-600 border-red-200';
      case 'green':
        return 'bg-green-50 text-green-600 border-green-200';
      default:
        return 'bg-gray-50 text-gray-600 border-gray-200';
    }
  };

  return (
    <div className={`w-full max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Tables Border Colors</h2>
      </div>

      {/* Table Content */}
      <div className="p-6">
        <div className="overflow-hidden rounded-lg border border-[#487FFF]">
          <table className="w-full">
            {/* Table Header */}
            <thead className="bg-[#F5F6FA]">
              <tr>
                <th className="border-r border-b border-[#487FFF] px-6 py-3 text-left">
                  <div className="flex items-center gap-2">
                    <Checkbox className="h-5 w-5" />
                    <span className="text-base font-medium text-gray-900">S.L</span>
                  </div>
                </th>
                <th className="border-r border-b border-[#487FFF] px-4 py-3 text-center">
                  <span className="text-base font-medium text-gray-900">Status</span>
                </th>
                <th className="border-b border-[#487FFF] px-4 py-3 text-left">
                  <span className="text-base font-medium text-gray-900">Amount</span>
                </th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="bg-white">
              {sampleData.map((row, index) => (
                <tr key={row.id}>
                  <td className="border-r border-b border-[#487FFF] px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Checkbox className="h-5 w-5" />
                      <span className="text-base text-gray-600">{row.id}</span>
                    </div>
                  </td>
                  <td className="border-r border-b border-[#487FFF] px-4 py-4 text-center">
                    <div className="flex justify-center">
                      <span className={`px-4 py-1 rounded-full text-sm font-medium ${getStatusVariant(row.statusColor)}`}>
                        {row.status}
                      </span>
                    </div>
                  </td>
                  <td className="border-b border-[#487FFF] px-4 py-4">
                    <span className="text-base text-gray-600">{row.amount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}