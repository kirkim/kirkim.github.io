import { getAllPosts } from "@/lib/posts";
import { PostListPanel } from "@/app/_components/PostListPanel";

export default function Home() {
  return (
    <PostListPanel posts={getAllPosts()} page={1} title="최근 글" basePath="/" />
  );
}
