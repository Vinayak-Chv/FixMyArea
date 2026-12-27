import { Component } from 'react';
import { FiAlertTriangle, FiRefreshCw } from 'react-icons/fi';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center p-6 bg-civic-bg text-civic-text">
          <div className="max-w-md w-full bg-civic-card border border-civic-border rounded-xl p-6 text-center shadow-xs space-y-3">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-50 text-status-escalated mx-auto">
              <FiAlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-semibold text-civic-text">
              {this.props.fallbackTitle || 'Something went wrong'}
            </h2>
            <p className="text-sm text-civic-secondary">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer"
            >
              <FiRefreshCw className="w-4 h-4" />
              <span>Try again</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
