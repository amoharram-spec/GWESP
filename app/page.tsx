import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="relative isolate">
      {/* Hero Section */}
      <div className="relative h-[600px] overflow-hidden">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center z-0"
          style={{
            backgroundImage: "url('/gwu_campus_hero_1777004749505.png')",
            filter: "brightness(0.9)"
          }}
        />

        {/* White Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent z-10" />

        <div className="relative z-20 mx-auto max-w-7xl px-6 lg:px-8 h-full flex items-center">
          <div className="max-w-2xl">
            <h1 className="text-7xl font-black tracking-tighter text-[#00314a] leading-[0.9] uppercase">
              GW Med Early<br />
              Selection Program
            </h1>

            <div className="mt-12 flex items-center gap-x-6">
              <Link
                href="/signup"
                className="bg-[#0073c1] hover:bg-[#005fa0] text-white px-10 py-4 rounded font-bold text-lg transition-all uppercase tracking-wider shadow-lg"
              >
                Start Your Application
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <h2 className="text-base font-bold leading-7 text-[#aa9407] uppercase tracking-widest">Early Selection Program</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#00314a] sm:text-4xl">
              A Direct Path to Medicine at GW
            </p>
            <p className="mt-6 text-lg leading-8 text-gray-600">
              The George Washington University Early Selection Program allows high-achieving undergraduate students at GW to apply for early admission to the MD program.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
