import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { Button, Menu, MenuItem } from "../../../components/ui";

export function OwnerMenu({ id }: { id?: string }) {
    const navigate = useNavigate();

    return (
        <Menu
            align="end"
            className="kuki-menu"
            trigger={
                <Button variant="ghost" aria-label="More kuki options">
                    <Ellipsis size={22} />
                </Button>
            }
        >
            <MenuItem onSelect={() => void navigate("/p/" + id + "/edit")}>
                <Pencil size={16} /> Edit kuki
            </MenuItem>
            <MenuItem onSelect={() => void navigate("/p/" + id + "/delete")}>
                <Trash2 size={16} /> Delete kuki
            </MenuItem>
            <MenuItem>Cancel</MenuItem>
        </Menu>
    );
}
