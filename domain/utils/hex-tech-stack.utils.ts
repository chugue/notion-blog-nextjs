import { DEFAULT_TAG_ICON, toTagInfo } from '@/presentation/utils/to-tag-Info';
import { TechStackItem } from '../entities/hex-tech-stack';
import { TagFilterItem } from '../entities/post.entity';

export const toHexTechStackItem = (tagFilterItems: TagFilterItem[]): TechStackItem[] => {
    const techStackItems: TechStackItem[] = [];

    tagFilterItems.forEach((tagFilterItem) => {
        const tagInfo = toTagInfo(tagFilterItem.name);
        // 전용 아이콘이 없는 태그는 허니콤에서 물음표로만 보이므로 제외한다 (태그 목록에는 그대로 노출)
        if (tagInfo.icon === DEFAULT_TAG_ICON) return;
        techStackItems.push({
            name: tagInfo.name,
            icon: tagInfo.icon,
            color: tagInfo.color,
            tagName: tagInfo.tagName,
        });
    });

    return techStackItems;
};
