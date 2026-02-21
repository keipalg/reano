import ThumbnailCard, {
    ThumbnailCardProps,
} from "@/components/common/cards/ThumbnailCard";
import { Grid, GridItem } from "@/components/ui/grid";

type ThumbnailGridProps = {
    columns?: number;
    numItems?: number;
    items?: ThumbnailCardProps[];
};

const ThumbnailGrid = ({ columns = 3, items }: ThumbnailGridProps) => {
    return (
        <Grid className="gap-4" _extra={{ className: `grid-cols-${columns}` }}>
            {items?.map((item, index) => (
                <GridItem key={index} _extra={{ className: "col-span-1" }}>
                    <ThumbnailCard
                        title={item.title}
                        imageUrl={item.imageUrl}
                    />
                </GridItem>
            ))}
        </Grid>
    );
};

export default ThumbnailGrid;
