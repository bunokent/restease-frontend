const EmptyState = ({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: React.ElementType
    title: string
    description: string
    action?: React.ReactNode
}) => (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-muted bg-muted/30 px-4 py-12 sm:py-16 text-center">
        <Icon
            className="mb-4 h-12 w-12 sm:h-16 sm:w-16 text-muted-foreground/60"
            strokeWidth={1.5}
        />
        <h3 className="mb-2 text-base sm:text-lg font-semibold">{title}</h3>
        <p className="mb-6 max-w-md text-sm text-muted-foreground">{description}</p>
        {action}
    </div>
)

export default EmptyState