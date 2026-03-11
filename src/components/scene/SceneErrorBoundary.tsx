'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class SceneErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[SceneErrorBoundary] WebGL/Three.js error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-950">
          <div className="max-w-md text-center p-6">
            <div className="text-red-500 text-3xl mb-3">⚠</div>
            <h2 className="text-sm font-bold text-red-400 mb-2">3D Rendering Error</h2>
            <p className="text-xs text-gray-500 mb-4 font-mono">
              {this.state.error?.message || 'WebGL context lost or Three.js initialization failed.'}
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 bg-gray-800 text-gray-300 text-xs rounded border border-gray-700 hover:bg-gray-700 transition-colors"
            >
              Retry Rendering
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
