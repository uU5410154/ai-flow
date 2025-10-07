/**
 * Main Application Component
 * Two-layer flow builder with Designer and Executor tabs
 */

import React, { useState } from 'react';
import { DesignerProvider } from './contexts/DesignerContext';
import { ExecutorProvider } from './contexts/ExecutorContext';
import FlowDesigner from './components/designer/FlowDesigner';
import FlowExecutor from './components/executor/FlowExecutor';
import './styles/App.css';

type TabType = 'designer' | 'executor';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('designer');

  return (
    <DesignerProvider>
      <ExecutorProvider>
        <div className="app-container">
          {/* Header */}
          <header className="app-header">
            <div>
              <div className="app-title">
                <span>⚡</span>
                <span>Flow Template</span>
              </div>
              <div className="app-subtitle">
                Dual-Layer Workflow Builder
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                Port: 3005 | Backend: 3004 | MongoDB: 27017
              </div>
            </div>
          </header>

          {/* Tab Navigation */}
          <nav className="tab-navigation">
            <button
              className={`tab-button ${activeTab === 'designer' ? 'active' : ''}`}
              onClick={() => setActiveTab('designer')}
            >
              🎨 Designer
              <span className="tab-badge">Layer 1</span>
            </button>
            <button
              className={`tab-button ${activeTab === 'executor' ? 'active' : ''}`}
              onClick={() => setActiveTab('executor')}
            >
              ▶️ Executor
              <span className="tab-badge">Layer 2</span>
            </button>
          </nav>

          {/* Tab Content */}
          <main className="tab-content">
            {activeTab === 'designer' && <FlowDesigner />}
            {activeTab === 'executor' && <FlowExecutor />}
          </main>
        </div>
      </ExecutorProvider>
    </DesignerProvider>
  );
};

export default App;
