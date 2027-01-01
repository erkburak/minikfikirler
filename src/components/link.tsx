import type { ComponentProps } from "react";
import NextLink from "next/link";

/** Sayfalar her ziyaretçi için sunucuda hazırlanır; bu yüzden Next'in önceden yüklemesi işe yaramaz, yalnızca ekrandaki her bağlantı için sunucuya boş istek atar. Kapalıdır; bekleme ekranı olan panel menüsü `prefetch={null}` ile açar. */
export default function Link(p: ComponentProps<typeof NextLink>) { return <NextLink prefetch={false} {...p} />; }
