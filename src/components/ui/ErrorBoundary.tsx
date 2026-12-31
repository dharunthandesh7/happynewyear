import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'WebGL rendering error.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Experience Error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#080D24] text-[#FFF8EF] p-8 text-center">
          <div className="max-w-md">
            <h1 className="font-serif-display text-3xl text-[#FFD58A] mb-3">
              Our Little Universe
            </h1>
            <p className="font-serif-body text-xl text-[#FFF8EF]/80 mb-5">
              Something went wrong while opening the 3D garden.
            </p>
            <p className="text-xs text-[#FFF8EF]/45 mb-6">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="cursor-pointer px-6 py-2 rounded-full border border-[#FFD58A]/60 text-sm hover:bg-[#FFD58A]/20 transition"
            >
              Reload Garden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
