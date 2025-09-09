import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  selectedComponent: "AdminIntro",
};

const adminSidebarSlice = createSlice({
  name: "adminSidebar",
  initialState,
  reducers: {
    setSelectedComponent: (state, action) => {
      state.selectedComponent = action.payload;
    },
  },
});

export const { setSelectedComponent } = adminSidebarSlice.actions;
export default adminSidebarSlice.reducer;