import React, { useEffect } from 'react';
import { TableFeatureTree } from '@/components/table-feature-tree';
import { PrintableTableStructure } from '@/components/printable-table-structure';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { ArrowLeft, FileText, Download, Printer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


export default function TableStructure() {
  const { toast } = useToast();

  const downloadTextFile = async () => {
    try {
      // Create the text content directly
      const textContent = `================================================================================
                    TAGTEAM KNOWLEDGE HUB - TABLE FEATURE STRUCTURE
================================================================================

Date: ${new Date().toLocaleDateString()}
Version: 1.0

================================================================================
                              TABLE ARCHITECTURE OVERVIEW
================================================================================

Table
├── Cell
│   ├── Content type
│   │   ├── Text / Plain
│   │   ├── URL / Link
│   │   ├── Badge / Tag
│   │   ├── Rating (1-5 stars)
│   │   ├── Icon + Text
│   │   ├── Array / List
│   │   └── Date / Timestamp
│   │
│   ├── Interaction
│   │   ├── Read-only
│   │   └── Editable
│   │       ├── Click to expand
│   │       ├── Hover to preview
│   │       ├── Star toggle
│   │       └── Action menu
│   │
│   ├── Content
│   │   ├── Empty
│   │   ├── Truncated (ellipsis)
│   │   ├── Full text
│   │   └── Rich formatted
│   │
│   ├── Data quality
│   │   ├── Valid
│   │   ├── Missing
│   │   └── Placeholder
│   │
│   └── Accessories
│       ├── Tooltip on hover
│       ├── Sort indicator
│       └── Filter icon
│
├── Row
│   ├── Interaction
│   │   ├── Normal (24px height)
│   │   ├── Hover (highlight)
│   │   ├── Selected (blue)
│   │   └── Expanded (variable)
│   │
│   ├── States
│   │   ├── Collapsed
│   │   ├── Expanding (hover 500ms)
│   │   └── Expanded
│   │
│   └── Actions
│       ├── Expand/Collapse
│       ├── Select
│       ├── Edit
│       ├── Delete
│       └── View Relations
│
├── Column
│   ├── Width
│   │   ├── Fixed (ID: 60px)
│   │   ├── Flexible (Name: 1fr)
│   │   ├── Min/Max constrained
│   │   └── Auto-sized
│   │
│   ├── Visibility
│   │   ├── Always visible
│   │   └── Conditional
│   │
│   └── Actions
│       ├── Sort (asc/desc)
│       ├── Filter
│       │   ├── Type filter
│       │   ├── Category filter
│       │   ├── Rating filter
│       │   └── Date range
│       └── Resize (future)
│
├── Top bar
│   ├── Title
│   │   └── Logo & Title
│   │
│   └── Command format
│       ├── Search
│       │   ├── Global search
│       │   └── Instant filter
│       │
│       └── Controls
│           ├── Filter button
│           └── View toggle
│
├── Tabs
│   ├── Category tabs
│   │   ├── All (blue)
│   │   ├── AI Tools (purple)
│   │   ├── SaaS (green)
│   │   ├── Development (orange)
│   │   ├── E-commerce (pink)
│   │   └── [Dynamic categories]
│   │
│   └── Tab features
│       ├── Color coding
│       ├── Item count
│       └── Active indicator
│
├── Keyboard support
│   ├── Navigation
│   │   ├── Tab (next field)
│   │   ├── Arrow keys
│   │   └── Enter (expand)
│   │
│   └── Actions
│       ├── Space (toggle)
│       ├── Delete key
│       └── Escape (close)
│
└── Error handling
    ├── Loading states
    ├── Empty states
    ├── Network errors
    └── Validation errors

================================================================================
                           DATA FIELDS STRUCTURE
================================================================================

Knowledge Item
├── Core Fields
│   ├── ID (number)
│   ├── Name (text)
│   ├── URL (link)
│   ├── Type (enum)
│   └── Status (Active/Inactive)
│
├── Metadata Fields
│   ├── Category
│   ├── Tags (array)
│   ├── Description
│   ├── Rating (1-5)
│   └── Favorite (boolean)
│
├── Attribution Fields
│   ├── Creator/Author
│   ├── Organization
│   └── Date Added
│
├── Relationship Fields
│   ├── Parent Nodes
│   ├── Related Topics
│   └── Linked Tools
│
└── Extended Fields
    ├── Functionality
    ├── Notes/Comments
    ├── Attachments
    └── Full Description

================================================================================
                           TECHNICAL IMPLEMENTATION
================================================================================

Frontend Stack
├── React 18 with TypeScript
├── Tailwind CSS for styling
├── Radix UI components
├── TanStack Query for data
└── Wouter for routing

Backend Stack
├── Node.js with Express
├── PostgreSQL database
├── Drizzle ORM
├── OpenAI GPT-4o integration
└── WebSocket support

Grid Features
├── Ultra-dense 24px rows
├── Dynamic column widths
├── Sticky headers
├── Virtual scrolling ready
├── Hover expand (500ms delay)
└── Performance optimized

================================================================================
                           END OF DOCUMENT
================================================================================`;

      const blob = new Blob([textContent], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'TagTeam-Table-Structure.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Started",
        description: "Table structure document has been downloaded.",
      });
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: "Download Failed",
        description: "Could not download the file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handlePrint = () => {
    window.print();
    toast({
      title: "Print Dialog Opened",
      description: "Select your printer to print the table structure.",
    });
  };

  const exportAsPDF = () => {
    toast({
      title: "PDF Export",
      description: "Use the Print dialog and select 'Save as PDF' as your printer.",
    });
    window.print();
  };

  return (
    <>
      <PrintableTableStructure />
      <div className="min-h-screen bg-gray-100 p-8 screen-only">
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
            <Button variant="outline" size="sm" onClick={downloadTextFile}>
              <Download className="h-4 w-4 mr-2" />
              Download Text
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" size="sm" onClick={exportAsPDF}>
              <FileText className="h-4 w-4 mr-2" />
              Save as PDF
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
    </>
  );
}