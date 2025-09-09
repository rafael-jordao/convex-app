'use client';

import { useQuery } from 'convex/react';
import { api } from '../convex/_generated/api';

export default function Hero() {
  const tasks = useQuery(api.tasks.get);
  return (
    <section className="flex gap-[1rem] flex-col items-center">
      {tasks?.map(({ _id, text }) => (
        <div key={_id}>{text}</div>
      ))}
    </section>
  );
}
