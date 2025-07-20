import React from 'react';
import { TableFeatureTree } from '@/components/table-feature-tree';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { ArrowLeft, FileText, Download } from 'lucide-react';

export default function TableStructure() {
  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Grid
              </Button>
            </Link>
            <h1 className="text-3xl font-bold">Table Architecture</h1>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <FileText className="h-4 w-4 mr-2" />
              View Documentation
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export Structure
            </Button>
          </div>
        </div>

        {/* Feature Tree */}
        <TableFeatureTree />

        {/* Additional Information */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-lg mb-3">Cell Types</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>• Text, URL, Badge, Rating</li>
              <li>• Icon combinations</li>
              <li>• Array/List displays</li>
              <li>• Date/Time formats</li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-lg mb-3">Interaction Modes</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>• Click to expand rows</li>
              <li>• Hover preview (500ms)</li>
              <li>• Inline editing</li>
              <li>• Keyboard navigation</li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-lg mb-3">Data Features</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>• Multi-column sorting</li>
              <li>• Advanced filtering</li>
              <li>• Category grouping</li>
              <li>• Real-time search</li>
            </ul>
          </div>
        </div>

        {/* Technical Details */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-lg mb-3">Technical Implementation</h3>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <h4 className="font-medium mb-2">Frontend Stack</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• React 18 with TypeScript</li>
                <li>• Tailwind CSS for styling</li>
                <li>• Radix UI components</li>
                <li>• TanStack Query for data</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Grid Features</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• Ultra-dense 24px rows</li>
                <li>• Dynamic column widths</li>
                <li>• Sticky headers</li>
                <li>• Virtual scrolling ready</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}