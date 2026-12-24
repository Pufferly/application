import { ComponentType, PropsWithChildren, ReactNode } from "react";

interface ComposeProvidersWidgetProps extends PropsWithChildren {
	providers: readonly ComponentType<PropsWithChildren>[];
}

export const ComposeProvidersWidget = ({ providers, children }: ComposeProvidersWidgetProps) => (
	providers.reduceRight<ReactNode>((inner, Provider) => <Provider>{inner}</Provider>, children)
);

ComposeProvidersWidget.displayName = "ComposeProvidersWidget";