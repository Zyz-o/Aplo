import SwiftUI

struct SearchCategoryBar: View {
    @ObservedObject var model: LauncherModel
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    private var clearBackdrop: Bool { model.preferences.backgroundTransparency > 0.7 && !reduceTransparency }
    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 7) {
                SearchCategoryChip(title: model.text("全部"), selected: model.searchCategory == nil,
                                   accent: model.accentColor, clearBackdrop: clearBackdrop,
                                   fontSize: model.preferences.textPoints(11.5)) {
                    model.selectSearchCategory(nil)
                }
                ForEach(model.availableSearchCategories, id: \.self) { category in
                    SearchCategoryChip(title: model.text(category.title) + " · \(model.count(for: category))",
                                       selected: model.searchCategory == category,
                                       accent: model.accentColor, clearBackdrop: clearBackdrop,
                                       fontSize: model.preferences.textPoints(11.5)) {
                        model.selectSearchCategory(category)
                    }
                }
            }.padding(.vertical, 3)
        }.scrollIndicators(.hidden).frame(maxWidth: model.gridWidth)
    }
}

private struct SearchCategoryChip: View {
    let title: String
    let selected: Bool
    let accent: Color
    let clearBackdrop: Bool
    let fontSize: CGFloat
    let action: () -> Void
    @State private var hovered = false

    var body: some View {
        Button(action: action) {
            HStack(alignment: .center, spacing: 5) {
                if selected { Image(systemName: "checkmark").font(.system(size: 10, weight: .bold)) }
                Text(title)
                    .font(.system(size: fontSize, weight: selected ? .semibold : .regular))
                    .lineLimit(1)
            }
            .foregroundStyle(clearBackdrop ? Color.white : Color.primary)
            .padding(.horizontal, 12)
            .frame(height: 28)
            .background {
                if selected {
                    Capsule().fill(accent.opacity(clearBackdrop ? 0.45 : 0.20))
                } else if clearBackdrop {
                    Capsule().fill(.black.opacity(hovered ? 0.58 : 0.44))
                } else {
                    Capsule().fill(.primary.opacity(hovered ? 0.10 : 0.055))
                }
            }
            .overlay(Capsule().strokeBorder(selected ? accent.opacity(0.65) : (clearBackdrop ? .white.opacity(0.18) : .primary.opacity(0.08))))
        }
        .buttonStyle(.plain)
        .onHover { hovered = $0 }
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
