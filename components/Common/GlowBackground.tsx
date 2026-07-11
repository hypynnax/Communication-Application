export default function GlowBackground() {
  return (
    <>
      <div className="fixed inset-0 -z-50 bg-[#030712]" />

      <div className="fixed left-1/2 top-0 -z-40 h-[700px] w-[700px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[180px]" />

      <div className="fixed bottom-0 left-0 -z-40 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[150px]" />

      <div className="fixed right-0 top-1/3 -z-40 h-[350px] w-[350px] rounded-full bg-indigo-600/10 blur-[120px]" />
    </>
  );
}
