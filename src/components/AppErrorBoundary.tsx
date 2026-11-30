import { Component, type ErrorInfo, type ReactNode } from 'react'

type AppErrorBoundaryProps = {
  children: ReactNode
}

type AppErrorBoundaryState = {
  failed: boolean
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('blogstream runtime error', error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-dvh place-items-center bg-[#fafafa] px-5 text-center">
          <div className="max-w-[360px]">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#fff0f0] text-[22px] text-[#c92a37]">
              !
            </span>
            <h1 className="mt-4 text-[20px] font-semibold text-[#333]">页面暂时没有加载出来</h1>
            <p className="mt-2 text-[12px] leading-[1.7] text-[#666]">
              可能是网络波动或新版本资源正在更新，重新加载一次通常就能恢复。
            </p>
            <button
              type="button"
              className="mt-5 rounded-full bg-[#d92d3a] px-5 py-2.5 text-[12px] font-medium text-white transition hover:bg-[#b82431]"
              onClick={() => window.location.reload()}
            >
              重新加载
            </button>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
