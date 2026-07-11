interface Props {
  title: string;
  description: string;
}

export default function Heading({ title, description }: Props) {
  return (
    <div className="mx-auto mb-16 max-w-3xl text-center">
      <h2 className="text-4xl font-bold tracking-tight">{title}</h2>

      <p className="mt-5 text-zinc-400">{description}</p>
    </div>
  );
}
